
import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';

import { FacebookWebhookService } from './facebook-webhook.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('integrations/facebook/webhook')
@UseGuards(JwtAuthGuard)
export class FacebookWebhookController {
  constructor(
    private readonly facebookWebhookService: FacebookWebhookService,
  ) {}

  @Get()
  verifyWebhook(
    @Query('hub.mode') mode: string | undefined,
    @Query('hub.verify_token') token: string | undefined,
    @Query('hub.challenge') challenge: string | undefined,
  ) {
    return this.facebookWebhookService.verifyWebhook(
      mode,
      token,
      challenge,
    );
  }

  @Post()
  async receiveWebhook(
    @Body() body: unknown,
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-hub-signature-256') signature: string | undefined,
  ) {
    this.facebookWebhookService.verifyWebhookSignature(
      request.rawBody,
      signature,
    );

    return this.facebookWebhookService.processWebhookPayload(body);
  }
}
