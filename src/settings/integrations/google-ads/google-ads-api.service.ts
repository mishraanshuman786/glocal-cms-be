
import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { GoogleAdsOauthSessionsRepository } from '../../../common/repositories/google-ads-oauth-sessions.repository';
import { IntegrationEncryptionService } from '../common/integration-encryption.service';
import {
  GoogleAdsOauthService,
  GoogleSessionData,
} from './google-ads-oauth.service';

interface GoogleTokenResponse {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

interface AccessibleCustomersResponse {
  resourceNames?: string[];
}

interface GoogleAdsCustomer {
  id: string;
  descriptiveName?: string;
  manager?: boolean;
  testAccount?: boolean;
  currencyCode?: string;
  timeZone?: string;
}

interface GoogleAdsSearchResponse {
  results?: Array<{
    customer?: GoogleAdsCustomer;
  }>;
}

interface GoogleAdsCustomerClient {
  id: string;
  clientCustomer?: string;
  descriptiveName?: string;
  level: string | number;
  manager?: boolean;
  testAccount?: boolean;
  status?: string;
  currencyCode?: string;
  timeZone?: string;
}

interface GoogleAdsManagerClientSearchResponse {
  results?: Array<{
    customerClient?: GoogleAdsCustomerClient;
  }>;
}

interface GoogleAdsErrorResponse {
  error?: {
    message?: string;
    status?: string;
    details?: Array<{
      errors?: Array<{
        errorCode?: Record<string, string>;
        message?: string;
      }>;
    }>;
  };
}

export interface GoogleAdsAccount {
  customerId: string;
  name: string;
  isManager: boolean;
  isTestAccount: boolean;
  currencyCode: string | null;
  timeZone: string | null;
}

export interface GoogleAdsManagedAccount extends GoogleAdsAccount {
  level: number;
  status: string | null;
}

class GoogleAdsApiException extends BadRequestException {
  constructor(
    message: string,
    public readonly googleAdsErrorCode: string | null,
  ) {
    super(message);
  }
}

@Injectable()
export class GoogleAdsApiService {
  private readonly apiVersion = 'v26';
  private readonly tokenUrl = 'https://oauth2.googleapis.com/token';
  private readonly apiBaseUrl = 'https://googleads.googleapis.com';

  private readonly clientId: string;
  private readonly clientSecret: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly oauthService: GoogleAdsOauthService,
    private readonly sessionsRepository: GoogleAdsOauthSessionsRepository,
    private readonly encryptionService: IntegrationEncryptionService,
  ) {
    this.clientId =
      this.configService.get<string>('GOOGLE_ADS_CLIENT_ID') ?? '';

    this.clientSecret =
      this.configService.get<string>('GOOGLE_ADS_CLIENT_SECRET') ?? '';
  }

  private async getAccessToken(
    userId: string,
    sessionId: string,
  ): Promise<string> {
    const sessionData = await this.oauthService.getSessionData(
      userId,
      sessionId,
    );

    const expiresAt = new Date(
      sessionData.accessTokenExpiresAt,
    ).getTime();

    console.log('Google OAuth diagnostics:', {
      hasAccessToken: Boolean(sessionData.accessToken),
      hasRefreshToken: Boolean(sessionData.refreshToken),
      scope: sessionData.scope,
      tokenType: sessionData.tokenType,
      expiresAt: sessionData.accessTokenExpiresAt,
      isExpired: expiresAt <= Date.now(),
    });

    // Refresh one minute before the access token expires.
    if (expiresAt > Date.now() + 60_000) {
      return sessionData.accessToken;
    }

    if (!sessionData.refreshToken) {
      throw new BadRequestException(
        'Google refresh token is missing. Please reconnect Google Ads.',
      );
    }

    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      refresh_token: sessionData.refreshToken,
      grant_type: 'refresh_token',
    });

    const response = await fetch(this.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    const tokens = (await response.json()) as GoogleTokenResponse;

    if (!response.ok || !tokens.access_token) {
      throw new UnauthorizedException(
        tokens.error_description ||
          tokens.error ||
          'Unable to refresh Google access token. Please reconnect Google Ads.',
      );
    }

    const updatedSessionData: GoogleSessionData = {
      ...sessionData,
      accessToken: tokens.access_token,
      accessTokenExpiresAt: new Date(
        Date.now() + (tokens.expires_in ?? 3600) * 1000,
      ).toISOString(),
      // Google may omit refresh_token during a refresh.
      refreshToken: tokens.refresh_token ?? sessionData.refreshToken,
      tokenType: tokens.token_type ?? sessionData.tokenType,
    };

    await this.sessionsRepository.updateEncryptedData(
      sessionId,
      this.encryptionService.encrypt(updatedSessionData),
    );

    return updatedSessionData.accessToken;
  }

  private async googleAdsRequest<T>(
    url: string,
    accessToken: string,
    options?: RequestInit,
  ): Promise<T> {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
        ...options?.headers,
      },
    });

    const responseText = await response.text();

    let result: GoogleAdsErrorResponse & Record<string, unknown>;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new BadRequestException(
        'Google Ads returned an invalid JSON response',
      );
    }

    if (!response.ok) {
      const googleAdsError = result.error;

      const firstGoogleAdsDetail =
        googleAdsError?.details?.find(
          (detail) => detail.errors?.length,
        )?.errors?.[0];

      const errorCode = firstGoogleAdsDetail?.errorCode
        ? Object.values(firstGoogleAdsDetail.errorCode)[0]
        : null;

      const message =
        googleAdsError?.message ??
        'Google Ads API request failed';

      console.error('Google Ads API error:', {
        url,
        status: response.status,
        message,
        errorCode,
        detailedMessage: firstGoogleAdsDetail?.message,
      });

      if (response.status === 401) {
        throw new UnauthorizedException(message);
      }

      throw new GoogleAdsApiException(message, errorCode);
    }

    return result as T;
  }

  /**
   * Returns Google Ads accounts directly accessible
   * to the authenticated Google user.
   */
  async listAccessibleAccounts(
    userId: string,
    sessionId: string,
  ): Promise<{ accounts: GoogleAdsAccount[] }> {
    const accessToken = await this.getAccessToken(
      userId,
      sessionId,
    );

    const accessibleUrl =
      `${this.apiBaseUrl}/${this.apiVersion}` +
      '/customers:listAccessibleCustomers';

    const accessibleResponse =
      await this.googleAdsRequest<AccessibleCustomersResponse>(
        accessibleUrl,
        accessToken,
        { method: 'GET' },
      );

    const customerIds = [
      ...new Set(
        (accessibleResponse.resourceNames ?? [])
          .map((resourceName) =>
            resourceName.replace('customers/', ''),
          )
          .filter((id) => /^\d+$/.test(id)),
      ),
    ];

    const accountResults = await Promise.all(
      customerIds.map(async (customerId) => {
        const query = `
          SELECT
            customer.id,
            customer.descriptive_name,
            customer.manager,
            customer.test_account,
            customer.currency_code,
            customer.time_zone
          FROM customer
          LIMIT 1
        `;

        const detailsUrl =
          `${this.apiBaseUrl}/${this.apiVersion}` +
          `/customers/${customerId}/googleAds:search`;

        try {
          const details =
            await this.googleAdsRequest<GoogleAdsSearchResponse>(
              detailsUrl,
              accessToken,
              {
                method: 'POST',
                body: JSON.stringify({ query }),
              },
            );

          const customer = details.results?.[0]?.customer;

          if (!customer) {
            console.warn(
              `Google Ads account ${customerId} returned no customer details.`,
            );
            return null;
          }

          return {
            customerId,
            name:
              customer.descriptiveName ||
              `Google Ads account ${customerId}`,
            isManager: customer.manager ?? false,
            isTestAccount: customer.testAccount ?? false,
            currencyCode: customer.currencyCode ?? null,
            timeZone: customer.timeZone ?? null,
          } satisfies GoogleAdsAccount;
        } catch (error) {
          if (
            error instanceof GoogleAdsApiException &&
            error.googleAdsErrorCode === 'CUSTOMER_NOT_ENABLED'
          ) {
            console.warn(
              `Skipping unavailable Google Ads account: ${customerId}`,
            );

            return null;
          }

          throw error;
        }
      }),
    );

    return {
      accounts: accountResults.filter(
        (account): account is GoogleAdsAccount =>
          account !== null,
      ),
    };
  }

  /**
   * Returns the manager account and its direct client accounts.
   */
  async listManagerClientAccounts(
    userId: string,
    sessionId: string,
    managerCustomerId: string,
  ): Promise<{
    managerCustomerId: string;
    accounts: GoogleAdsManagedAccount[];
  }> {
    if (!/^\d{10}$/.test(managerCustomerId)) {
      throw new BadRequestException(
        'Invalid Google Ads manager customer ID.',
      );
    }

    const accessToken = await this.getAccessToken(
      userId,
      sessionId,
    );

    const query = `
      SELECT
        customer_client.client_customer,
        customer_client.id,
        customer_client.level,
        customer_client.manager,
        customer_client.descriptive_name,
        customer_client.status,
        customer_client.test_account,
        customer_client.currency_code,
        customer_client.time_zone
      FROM customer_client
      WHERE customer_client.level <= 1
    `;

    const url =
      `${this.apiBaseUrl}/${this.apiVersion}` +
      `/customers/${managerCustomerId}/googleAds:search`;

    const response =
      await this.googleAdsRequest<GoogleAdsManagerClientSearchResponse>(
        url,
        accessToken,
        {
          method: 'POST',
          body: JSON.stringify({ query }),
        },
      );

    const accounts: GoogleAdsManagedAccount[] = (
      response.results ?? []
    )
      .map((result) => result.customerClient)
      .filter(
        (
          customer,
        ): customer is GoogleAdsCustomerClient =>
          customer !== undefined,
      )
      .map((customer) => ({
        customerId: String(customer.id),
        name:
          customer.descriptiveName ||
          `Google Ads account ${customer.id}`,
        isManager: customer.manager ?? false,
        isTestAccount: customer.testAccount ?? false,
        currencyCode: customer.currencyCode ?? null,
        timeZone: customer.timeZone ?? null,
        level: Number(customer.level),
        status: customer.status ?? null,
      }));

    return {
      managerCustomerId,
      accounts,
    };
  }
}
