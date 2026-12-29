import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';

import {
  FacebookWebhookEventsRepository,
  type FacebookWebhookEvent,
} from '../../../common/repositories/facebook-webhook-events.repository';
import { EnquiriesRepository } from '../../../common/repositories/enquiries.repository';
import { LeadIntegrationsRepository } from '../../../common/repositories/lead-integrations.repository';

import { FacebookLeadService } from './facebook-lead.service';
import { IntegrationEncryptionService } from '../common/integration-encryption.service';

interface MetaWebhookEntry {
  id?: unknown;
  time?: unknown;
  changes?: unknown;
}

interface MetaWebhookChange {
  field?: unknown;
  value?: unknown;
}

interface MetaWebhookValue {
  page_id?: unknown;
  form_id?: unknown;
  leadgen_id?: unknown;
}

interface FacebookIntegrationCredentials {
  pageAccessToken: string;
  userAccessToken?: string;
  userTokenExpiresAt?: string | null;
  tokenType?: string;
}

@Injectable()
export class FacebookWebhookService {
  constructor(
    private readonly configService: ConfigService,
    private readonly facebookWebhookEventsRepository: FacebookWebhookEventsRepository,
    private readonly facebookLeadService: FacebookLeadService,
    private readonly leadIntegrationsRepository: LeadIntegrationsRepository,
    private readonly enquiriesRepository: EnquiriesRepository,
    private readonly encryptionService: IntegrationEncryptionService,
  ) {}

  verifyWebhook(
    mode: string | undefined,
    token: string | undefined,
    challenge: string | undefined,
  ): string {
    const expectedToken = this.configService.get<string>(
      'META_WEBHOOK_VERIFY_TOKEN',
    );

    if (!expectedToken) {
      throw new InternalServerErrorException(
        'Meta webhook verify token is not configured',
      );
    }

    if (
      mode !== 'subscribe' ||
      !this.isValidToken(token, expectedToken) ||
      !challenge
    ) {
      throw new UnauthorizedException('Invalid webhook verification request');
    }

    return challenge;
  }

  verifyWebhookSignature(
    rawBody: Buffer | undefined,
    signature: string | undefined,
  ): void {
    const appSecret = this.configService.get<string>('META_APP_SECRET');

    if (!appSecret) {
      throw new InternalServerErrorException(
        'Meta app secret is not configured',
      );
    }

    if (!rawBody || !signature) {
      throw new UnauthorizedException('Missing webhook signature or body');
    }

    if (!/^sha256=[a-f0-9]{64}$/i.test(signature)) {
      throw new UnauthorizedException('Invalid webhook signature format');
    }

    const receivedSignature = Buffer.from(signature.slice(7), 'hex');

    const expectedSignature = createHmac('sha256', appSecret)
      .update(rawBody)
      .digest();

    if (
      receivedSignature.length !== expectedSignature.length ||
      !timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
  }

  async processWebhookPayload(payload: unknown) {
    if (!this.isRecord(payload) || payload.object !== 'page') {
      return {
        received: true,
        created: 0,
        updated: 0,
        duplicates: 0,
        ignored: 0,
      };
    }

    const entries = Array.isArray(payload.entry)
      ? (payload.entry as MetaWebhookEntry[])
      : [];

    let created = 0;
    let updated = 0;
    let duplicates = 0;
    let ignored = 0;

    for (const entry of entries) {
      if (!this.isRecord(entry) || !Array.isArray(entry.changes)) {
        continue;
      }

      for (const change of entry.changes as MetaWebhookChange[]) {
        if (!this.isRecord(change) || !this.isRecord(change.value)) {
          ignored++;
          continue;
        }

        let eventType: 'LEADGEN' | 'LEADGEN_UPDATE';

        if (change.field === 'leadgen') {
          eventType = 'LEADGEN';
        } else if (change.field === 'leadgen_update') {
          eventType = 'LEADGEN_UPDATE';
        } else {
          ignored++;
          continue;
        }

        const value = change.value as MetaWebhookValue;

        const pageId =
          this.toNonEmptyString(value.page_id) ??
          this.toNonEmptyString(entry.id);

        const leadgenId = this.toNonEmptyString(value.leadgen_id);
        const formId = this.toNonEmptyString(value.form_id);

        if (!pageId || !leadgenId) {
          ignored++;
          continue;
        }

        let event: FacebookWebhookEvent | null = null;

        try {
          event = await this.facebookWebhookEventsRepository.create({
            pageId,
            formId,
            leadgenId,
            eventType,
            payload: change as Record<string, unknown>,
          });

          if (!event) {
            event =
              await this.facebookWebhookEventsRepository.findByPageLeadAndEventType(
                pageId,
                leadgenId,
                eventType,
              );
          }

          if (!event) {
            throw new InternalServerErrorException(
              'Unable to create or retrieve Facebook webhook event',
            );
          }

          if (event.status === 'PROCESSED') {
            duplicates++;
            continue;
          }

          await this.facebookWebhookEventsRepository.updateStatus(
            event.id,
            'PROCESSING',
          );

          const result = await this.importLead({
            pageId,
            leadgenId,
          });

          await this.facebookWebhookEventsRepository.updateStatus(
            event.id,
            'PROCESSED',
          );

          if (result === 'created') {
            created++;
          } else if (result === 'updated') {
            updated++;
          } else {
            duplicates++;
          }
        } catch (error) {
          if (event) {
            await this.facebookWebhookEventsRepository.updateStatus(
              event.id,
              'FAILED',
              error instanceof Error
                ? error.message.slice(0, 1900)
                : 'Unknown Facebook lead processing error',
            );
          }

          throw error;
        }
      }
    }

    return {
      received: true,
      created,
      updated,
      duplicates,
      ignored,
    };
  }

  private async importLead(input: {
    pageId: string;
    leadgenId: string;
  }): Promise<'created' | 'updated' | 'duplicate'> {
    const integration =
      await this.leadIntegrationsRepository.findActiveByProviderAndExternalAccountId(
        'FACEBOOK',
        input.pageId,
      );

    if (!integration) {
      throw new Error(
        `No active Facebook integration found for Page ${input.pageId}`,
      );
    }

    if (!integration.encryptedCredentials) {
      throw new Error(
        'Facebook integration has no encrypted credentials. Reconnect the Page.',
      );
    }

    const credentials =
      this.encryptionService.decrypt<FacebookIntegrationCredentials>(
        integration.encryptedCredentials,
      );

    if (!credentials.pageAccessToken) {
      throw new Error(
        'Facebook Page access token is missing. Reconnect the Page.',
      );
    }

    const facebookLead = await this.facebookLeadService.getLeadById(
      input.leadgenId,
      credentials.pageAccessToken,
    );

    const mapped = this.mapFacebookLead(facebookLead.fields);

    const rawPayload: Record<string, unknown> = {
      id: facebookLead.id,
      formId: facebookLead.formId,
      adId: facebookLead.adId,
      createdTime: facebookLead.createdTime,
      fieldData: facebookLead.rawFieldData,
    };

    const capturedAt = facebookLead.createdTime
      ? new Date(facebookLead.createdTime)
      : new Date();

    const validCapturedAt = Number.isNaN(capturedAt.getTime())
      ? new Date()
      : capturedAt;

    const existing = await this.enquiriesRepository.findByExternalLeadId(
      integration.id,
      facebookLead.id,
    );

    const enquiryData = {
      clientName: mapped.clientName || 'Facebook Lead',
      companyName: mapped.companyName,
      mobile: mapped.mobile,
      alternateMobile: mapped.alternateMobile,
      email: mapped.email,
      interestedCountry: mapped.interestedCountry,
      interestedPlace: mapped.interestedPlace, 
      city: mapped.city,
      pincode: mapped.pincode,
      address: mapped.address,
      enquirySourceId: integration.enquirySourceId,
      sourceProvider: 'FACEBOOK' as const,
      integrationId: integration.id,
      externalLeadId: facebookLead.id,
      externalFormId: facebookLead.formId,
      externalAdId: facebookLead.adId,
      customFields: mapped.customFields,
      rawPayload,
      capturedAt: validCapturedAt,
    };

    if (existing) {
      await this.enquiriesRepository.updateByExternalLeadId(
        integration.id,
        facebookLead.id,
        enquiryData,
      );

      return 'updated';
    }

    const inserted = await this.enquiriesRepository.createImported({
      ...enquiryData,
      enquiryNumber: this.generateEnquiryNumber(),
      status: 'PENDING',
    });

    if (inserted) {
      return 'created';
    }

    const afterConflict = await this.enquiriesRepository.findByExternalLeadId(
      integration.id,
      facebookLead.id,
    );

    if (afterConflict) {
      return 'duplicate';
    }

    throw new InternalServerErrorException(
      'Facebook enquiry could not be created',
    );
  }


private mapFacebookLead(fields: Record<string, string[]>) {
  // Normalize Facebook question names so punctuation and casing
  // differences do not affect field matching.
  const normalizeKey = (key: string) =>
    key.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

  const normalizedFields = new Map(
    Object.entries(fields).map(([key, values]) => [
      normalizeKey(key),
      values,
    ]),
  );

  const get = (...keys: string[]): string | undefined => {
    for (const key of keys) {
      const values = normalizedFields.get(normalizeKey(key));
      const value = this.getValidFacebookField(values?.[0]);

      if (value) {
        return value;
      }
    }

    return undefined;
  };

  // Standard contact and location fields.
  const mappedKeys = new Set([
    'full_name',
    'first_name',
    'last_name',
    'email',
    'phone_number',
    'phone',
    'mobile',
    'alternate_phone',
    'alternate_mobile_number',
    'company_name',
    'company',
    'city',
    'zip_code',
    'postal_code',
    'street_address',
    'address',

    // Country question aliases.
    'country',
    'interested_country',
    'which_country_would_you_like_to_visit',

    // Place question aliases.
    'place',
    'interested_place',
    'preferred_place',
    'which_city_or_place_are_you_interested_in',
  ]);

  // Keep all other Facebook answers as additional fields.
  const customFields: Record<string, unknown> = {};

  for (const [key, values] of Object.entries(fields)) {
    if (mappedKeys.has(normalizeKey(key))) {
      continue;
    }

    const validValues = values
      .map((value) => this.getValidFacebookField(value))
      .filter((value): value is string => value !== null);

    if (validValues.length > 0) {
      customFields[key] =
        validValues.length === 1 ? validValues[0] : validValues;
    }
  }

  const fullName = get('full_name');
  const firstName = get('first_name');
  const lastName = get('last_name');

  const clientName =
    fullName ??
    ([firstName, lastName].filter(Boolean).join(' ') || 'Facebook Lead');

  return {
    clientName,
    companyName: get('company_name', 'company'),
    mobile: this.getValidPhone(get('phone_number', 'phone', 'mobile')),
    alternateMobile: this.getValidPhone(
      get('alternate_mobile_number', 'alternate_phone'),
    ),
    email: get('email'),

    // Dedicated enquiry destination fields.
    interestedCountry: get(
      'which_country_would_you_like_to_visit',
      'interested_country',
      'country',
    ),

    interestedPlace: get(
      'which_city_or_place_are_you_interested_in',
      'interested_place',
      'preferred_place',
      'place',
    ),

    city: get('city'),
    pincode: get('zip_code', 'postal_code'),
    address: get('street_address', 'address'),

    customFields,
  };
}


 private getValidFacebookField(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();

  if (
    !normalized ||
    /^<test lead:.*>$/i.test(normalized)
  ) {
    return null;
  }

  return normalized;
}

  private getValidPhone(value: unknown): string | null {
    const normalized = this.getValidFacebookField(value);

    if (!normalized || normalized.length > 30) {
      return null;
    }

    return normalized;
  }

  private isValidToken(
    receivedToken: string | undefined,
    expectedToken: string,
  ): boolean {
    if (!receivedToken) {
      return false;
    }

    const received = Buffer.from(receivedToken);
    const expected = Buffer.from(expectedToken);

    return (
      received.length === expected.length && timingSafeEqual(received, expected)
    );
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  private toNonEmptyString(value: unknown): string | null {
    if (typeof value !== 'string' && typeof value !== 'number') {
      return null;
    }

    const result = String(value).trim();

    return result.length > 0 ? result : null;
  }

  private generateEnquiryNumber(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const suffix = randomBytes(4).toString('hex').toUpperCase();

    return `ENQ-${year}${month}-${suffix}`;
  }
}
