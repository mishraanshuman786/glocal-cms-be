
import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';

import type { Request, Response } from 'express';

import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';

import { GoogleAdsApiService } from './google-ads-api.service';
import { GoogleAdsOauthService } from './google-ads-oauth.service';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    roleId: string;
    roleName: string;
  };
}

@Controller('integrations/google-ads')
export class GoogleAdsOauthController {
  constructor(
    private readonly googleAdsOauthService: GoogleAdsOauthService,
    private readonly googleAdsApiService: GoogleAdsApiService,
  ) {}

  // Start Google Ads OAuth.
  @UseGuards(JwtAuthGuard)
  @Get('connect')
  async connect(@Req() request: AuthenticatedRequest) {
    return this.googleAdsOauthService.startOAuth(
      request.user.id,
    );
  }

  // Public endpoint: Google redirects here after consent.
  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Query('error_description') errorDescription: string,
    @Res() response: Response,
  ) {
    const frontendUrl =
      process.env.FRONTEND_URL ?? 'http://localhost:3000';

    const integrationUrl =
      `${frontendUrl}/settings/integrations/google-ads`;

    if (error) {
      return response.redirect(
        `${integrationUrl}?oauthError=${encodeURIComponent(
          errorDescription || error,
        )}`,
      );
    }

    try {
      const result =
        await this.googleAdsOauthService.handleCallback(
          code,
          state,
        );

      return response.redirect(result.redirectUrl);
    } catch (callbackError) {
      const message =
        callbackError instanceof Error
          ? callbackError.message
          : 'Google Ads OAuth failed';

      return response.redirect(
        `${integrationUrl}?oauthError=${encodeURIComponent(message)}`,
      );
    }
  }

  // Retrieve accounts directly accessible to the Google user.
  @UseGuards(JwtAuthGuard)
  @Get('accounts')
  async getAccounts(
    @Req() request: AuthenticatedRequest,
    @Query('sessionId') sessionId: string,
  ) {
    if (!sessionId) {
      throw new BadRequestException(
        'Google Ads OAuth session ID is required',
      );
    }

    return this.googleAdsApiService.listAccessibleAccounts(
      request.user.id,
      sessionId,
    );
  }

  // Retrieve manager account and its direct client accounts.
 
  // Retrieve manager account and its direct client accounts.
  @UseGuards(JwtAuthGuard)
  @Get('accounts/:managerCustomerId/clients')
  async getManagerClientAccounts(
    @Req() request: AuthenticatedRequest,
    @Query('sessionId') sessionId: string,
    @Param('managerCustomerId') managerCustomerId: string,
  ) {
    if (!sessionId) {
      throw new BadRequestException(
        'Google Ads OAuth session ID is required',
      );
    }

    if (!managerCustomerId) {
      throw new BadRequestException(
        'Google Ads manager customer ID is required',
      );
    }

    return this.googleAdsApiService.listManagerClientAccounts(
      request.user.id,
      sessionId,
      managerCustomerId,
    );
  }

}
