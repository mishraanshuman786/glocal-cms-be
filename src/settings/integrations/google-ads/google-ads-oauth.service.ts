import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';

import { GoogleAdsOauthSessionsRepository } from '../../../common/repositories/google-ads-oauth-sessions.repository';
import { IntegrationEncryptionService } from '../common/integration-encryption.service';

interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

export interface GoogleSessionData {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  scope: string | null;
  tokenType: string | null;
}

@Injectable()
export class GoogleAdsOauthService {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;
  private readonly frontendUrl: string;

  private readonly authorizationUrl =
    'https://accounts.google.com/o/oauth2/v2/auth';

  private readonly tokenUrl = 'https://oauth2.googleapis.com/token';

  private readonly scope = 'https://www.googleapis.com/auth/adwords';

  constructor(
    private readonly configService: ConfigService,
    private readonly sessionsRepository: GoogleAdsOauthSessionsRepository,
    private readonly encryptionService: IntegrationEncryptionService,
  ) {
    this.clientId =
      this.configService.get<string>('GOOGLE_ADS_CLIENT_ID') ?? '';

    this.clientSecret =
      this.configService.get<string>('GOOGLE_ADS_CLIENT_SECRET') ?? '';

    this.redirectUri =
      this.configService.get<string>('GOOGLE_ADS_REDIRECT_URI') ?? '';

    this.frontendUrl =
      this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
  }

  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private get frontendIntegrationUrl() {
    return `${this.frontendUrl}/settings/integrations/google-ads`;
  }

  async startOAuth(userId: string) {
    if (!this.clientId || !this.clientSecret || !this.redirectUri) {
      throw new InternalServerErrorException(
        'Google Ads OAuth environment variables are missing',
      );
    }

    const state = randomBytes(32).toString('hex');

    await this.sessionsRepository.create({
      stateHash: this.hash(state),
      userId,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: this.scope,
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
      state,
    });

    return {
      authorizationUrl: `${this.authorizationUrl}?${params.toString()}`,
    };
  }

  async handleCallback(code: string, state: string) {
    if (!code || !state) {
      throw new BadRequestException(
        'Google authorization code or state is missing',
      );
    }

    const session = await this.sessionsRepository.findByStateHash(
      this.hash(state),
    );

    if (!session) {
      throw new UnauthorizedException('Invalid Google OAuth state');
    }

    if (session.usedAt) {
      throw new UnauthorizedException(
        'Google OAuth state has already been used',
      );
    }

    if (session.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Google OAuth session has expired');
    }

    // Mark the state as used before exchanging the authorization code.
    await this.sessionsRepository.markUsed(session.id);

    try {
      const body = new URLSearchParams({
        code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri,
        grant_type: 'authorization_code',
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
        throw new BadRequestException(
          tokens.error_description ||
            tokens.error ||
            'Google token exchange failed',
        );
      }

      if (!tokens.refresh_token) {
        throw new BadRequestException(
          'Google did not return a refresh token. Please reconnect and grant offline access.',
        );
      }

      const sessionData: GoogleSessionData = {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        accessTokenExpiresAt: new Date(
          Date.now() + tokens.expires_in * 1000,
        ).toISOString(),
        scope: tokens.scope ?? null,
        tokenType: tokens.token_type ?? null,
      };

      const encryptedData = this.encryptionService.encrypt(sessionData);

      await this.sessionsRepository.updateEncryptedData(
        session.id,
        encryptedData,
      );

      await this.sessionsRepository.updateExpiresAt(
        session.id,
        new Date(Date.now() + 30 * 60 * 1000),
      );

      return {
        redirectUrl:
          `${this.frontendIntegrationUrl}` +
          `?oauthSessionId=${encodeURIComponent(session.id)}`,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Google Ads OAuth failed';

      return {
        redirectUrl:
          `${this.frontendIntegrationUrl}` +
          `?oauthError=${encodeURIComponent(message)}`,
      };
    }
  }

 async getSessionData(userId: string, sessionId: string) {
    const session = await this.sessionsRepository.findById(sessionId);

    if (!session || session.userId !== userId) {
      throw new NotFoundException('Google Ads OAuth session not found');
    }

    if (
      !session.usedAt ||
      session.expiresAt.getTime() < Date.now() ||
      !session.encryptedData
    ) {
      throw new BadRequestException(
        'Google Ads OAuth session is incomplete or expired',
      );
    }

    return this.encryptionService.decrypt<GoogleSessionData>(
      session.encryptedData,
    );
  }
}
