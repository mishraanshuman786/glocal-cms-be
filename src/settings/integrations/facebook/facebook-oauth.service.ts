import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';

import { FacebookOauthSessionsRepository } from '../../../common/repositories/facebook-oauth-sessions.repository';
import { IntegrationEncryptionService } from '../common/integration-encryption.service';
import { LeadIntegrationsRepository } from '../../../common/repositories/lead-integrations.repository';
import { EnquirySourcesRepository } from '../../../common/repositories/enquiry-sources.repository';

interface FacebookTokenResponse {
  access_token: string;
  token_type?: string;
  expires_in?: number;
}

interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
  tasks?: string[];
}

interface FacebookPagesResponse {
  data: FacebookPage[];
  paging?: {
    next?: string;
  };
}

interface FacebookSessionData {
  userAccessToken: string;
  userTokenExpiresAt: string | null;
  pages: FacebookPage[];
}

@Injectable()
export class FacebookOauthService {
  private readonly graphVersion: string;
  private readonly appId: string;
  private readonly appSecret: string;
  private readonly redirectUri: string;
  private readonly frontendUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly sessionsRepository: FacebookOauthSessionsRepository,
    private readonly encryptionService: IntegrationEncryptionService,
    private readonly integrationsRepository: LeadIntegrationsRepository,
    private readonly enquirySourcesRepository: EnquirySourcesRepository,
  ) {
    this.graphVersion =
      this.configService.get<string>('META_GRAPH_API_VERSION') ?? 'v27.0';

    this.appId = this.configService.get<string>('META_APP_ID') ?? '';

    this.appSecret = this.configService.get<string>('META_APP_SECRET') ?? '';

    this.redirectUri =
      this.configService.get<string>('META_OAUTH_REDIRECT_URI') ?? '';

    this.frontendUrl =
      this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
  }

  private get graphBaseUrl() {
    return `https://graph.facebook.com/${this.graphVersion}`;
  }

  private get oauthUrl() {
    return `https://www.facebook.com/${this.graphVersion}/dialog/oauth`;
  }

  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private async graphRequest<T>(
    url: string,
    options?: RequestInit,
  ): Promise<T> {
    const response = await fetch(url, options);

    const result = (await response.json()) as {
      error?: {
        message?: string;
      };
    };

    if (!response.ok) {
      throw new BadRequestException(
        result?.error?.message ?? 'Facebook Graph API request failed',
      );
    }

    return result as T;
  }

  async startOAuth(userId: string) {
    if (!this.appId || !this.appSecret || !this.redirectUri) {
      throw new InternalServerErrorException(
        'Facebook OAuth environment variables are missing',
      );
    }

    const state = randomBytes(32).toString('hex');

    await this.sessionsRepository.create({
      stateHash: this.hash(state),
      userId,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const params = new URLSearchParams({
      client_id: this.appId,
      redirect_uri: this.redirectUri,
      state,
      response_type: 'code',
      scope: [
        'leads_retrieval',
        'pages_show_list',
        'pages_read_engagement',
        'pages_manage_metadata',
        'ads_management',
      ].join(','),
    });

    return {
      authorizationUrl: `${this.oauthUrl}?${params.toString()}`,
    };
  }

  async handleCallback(code: string, state: string) {
    if (!code || !state) {
      throw new BadRequestException(
        'Facebook authorization code or state is missing',
      );
    }

    const session = await this.sessionsRepository.findByStateHash(
      this.hash(state),
    );

    if (!session) {
      throw new UnauthorizedException('Invalid Facebook OAuth state');
    }

    if (session.usedAt) {
      throw new UnauthorizedException(
        'Facebook OAuth state has already been used',
      );
    }

    if (session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Facebook OAuth session has expired');
    }

    // Mark the state as used before exchanging the code.
    // This prevents a second callback from reusing it.
    await this.sessionsRepository.markUsed(session.id);

    try {
      const shortTokenUrl = new URL(`${this.graphBaseUrl}/oauth/access_token`);

      shortTokenUrl.search = new URLSearchParams({
        client_id: this.appId,
        client_secret: this.appSecret,
        redirect_uri: this.redirectUri,
        code,
      }).toString();

      const shortToken = await this.graphRequest<FacebookTokenResponse>(
        shortTokenUrl.toString(),
      );

      const longTokenUrl = new URL(`${this.graphBaseUrl}/oauth/access_token`);

      longTokenUrl.search = new URLSearchParams({
        grant_type: 'fb_exchange_token',
        client_id: this.appId,
        client_secret: this.appSecret,
        fb_exchange_token: shortToken.access_token,
      }).toString();

      const longToken = await this.graphRequest<FacebookTokenResponse>(
        longTokenUrl.toString(),
      );

      const userTokenExpiresAt = longToken.expires_in
        ? new Date(Date.now() + longToken.expires_in * 1000).toISOString()
        : null;

      const meUrl = new URL(`${this.graphBaseUrl}/me`);

      meUrl.search = new URLSearchParams({
        fields: 'id',
        access_token: longToken.access_token,
      }).toString();

      const me = await this.graphRequest<{ id: string }>(meUrl.toString());

      const pagesUrl = new URL(`${this.graphBaseUrl}/${me.id}/accounts`);

      pagesUrl.search = new URLSearchParams({
        fields: 'id,name,access_token,tasks',
        limit: '100',
        access_token: longToken.access_token,
      }).toString();

      const pagesResponse = await this.graphRequest<FacebookPagesResponse>(
        pagesUrl.toString(),
      );

      const encryptedData = this.encryptionService.encrypt({
        userAccessToken: longToken.access_token,
        userTokenExpiresAt,
        pages: pagesResponse.data ?? [],
      } satisfies FacebookSessionData);

      await this.sessionsRepository.updateEncryptedData(
        session.id,
        encryptedData,
      );

      return {
        redirectUrl:
          `${this.frontendUrl}/settings/integrations/facebook` +
          `?oauthSessionId=${encodeURIComponent(session.id)}`,
      };
    } catch (error) {
         console.error('Facebook OAuth callback error:', error);
      const message =
        error instanceof Error ? error.message : 'Facebook OAuth failed';

      return {
        redirectUrl:
          `${this.frontendUrl}/settings/integrations/facebook` +
          `?oauthError=${encodeURIComponent(message)}`,
      };
    }
  }

  async getPages(userId: string, sessionId: string) {
    const session = await this.sessionsRepository.findById(sessionId);

    if (!session || session.userId !== userId) {
      throw new NotFoundException('Facebook OAuth session not found');
    }

    if (
      !session.usedAt ||
      session.expiresAt.getTime() < Date.now() ||
      !session.encryptedData
    ) {
      throw new BadRequestException(
        'Facebook OAuth session is incomplete or expired',
      );
    }

    const data = this.encryptionService.decrypt<FacebookSessionData>(
      session.encryptedData,
    );

    return {
      pages: data.pages.map((page) => ({
        id: page.id,
        name: page.name,
        tasks: page.tasks ?? [],
      })),
    };
  }

  async connectPage(
    userId: string,
    input: {
      sessionId: string;
      pageId: string;
      enquirySourceId: string;
      name?: string;
    },
  ) {
    const session = await this.sessionsRepository.findById(input.sessionId);

    if (!session || session.userId !== userId) {
      throw new NotFoundException('Facebook OAuth session not found');
    }

    if (!session.encryptedData || session.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Facebook OAuth session has expired');
    }

    const data = this.encryptionService.decrypt<FacebookSessionData>(
      session.encryptedData,
    );

    const page = data.pages.find((item) => item.id === input.pageId);

    if (!page) {
      throw new BadRequestException(
        'Selected Facebook Page is not available in this session',
      );
    }

    const source = await this.enquirySourcesRepository.findById(
      input.enquirySourceId,
    );

    if (!source || !source.isActive) {
      throw new BadRequestException('Selected enquiry source is not active');
    }

    // Subscribe this Page to the app's leadgen webhook.
    const subscribeUrl = new URL(
      `${this.graphBaseUrl}/${page.id}/subscribed_apps`,
    );

    subscribeUrl.search = new URLSearchParams({
      subscribed_fields: 'leadgen',
      access_token: page.access_token,
    }).toString();

    await this.graphRequest<{ success: boolean }>(subscribeUrl.toString(), {
      method: 'POST',
    });

    const existing =
      await this.integrationsRepository.findByProviderAndExternalAccountId(
        'FACEBOOK',
        page.id,
      );

    const credentials = {
      pageAccessToken: page.access_token,
      userAccessToken: data.userAccessToken,
      userTokenExpiresAt: data.userTokenExpiresAt,
      tokenType: 'USER_LONG_LIVED_PAGE',
    };

    const encryptedCredentials = this.encryptionService.encrypt(credentials);

    const tokenExpiresAt = data.userTokenExpiresAt
      ? new Date(data.userTokenExpiresAt)
      : null;

    if (existing) {
      await this.integrationsRepository.update(existing.id, {
        name: input.name?.trim() || page.name,
        externalAccountName: page.name,
        enquirySourceId: input.enquirySourceId,
        encryptedCredentials,
        tokenExpiresAt,
        tokenType: 'USER_LONG_LIVED_PAGE',
        status: 'ACTIVE',
        lastError: null,
        updatedAt: new Date(),
      });
    } else {
      await this.integrationsRepository.create({
        provider: 'FACEBOOK',
        name: input.name?.trim() || page.name,
        externalAccountId: page.id,
        externalAccountName: page.name,
        enquirySourceId: input.enquirySourceId,
        encryptedCredentials,
        tokenExpiresAt,
        tokenType: 'USER_LONG_LIVED_PAGE',
        status: 'ACTIVE',
      });
    }

    return {
      message: 'Facebook Page connected successfully',
      page: {
        id: page.id,
        name: page.name,
      },
    };
  }
}
