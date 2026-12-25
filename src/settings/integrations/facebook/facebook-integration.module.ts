import { Module } from '@nestjs/common';

import { DatabaseModule } from '../../../database/database.module';
import { EnquiriesModule } from '../../../enquiries/enquiries.module';
import { LeadIntegrationsModule } from '../lead-integrations/lead-integrations.module';

import { FacebookWebhookController } from './facebook-webhook.controller';
import { FacebookOauthController } from './facebook-oauth.controller';

import { FacebookWebhookService } from './facebook-webhook.service';
import { FacebookLeadService } from './facebook-lead.service';
import { FacebookOauthService } from './facebook-oauth.service';

import { FacebookWebhookEventsRepository } from '../../../common/repositories/facebook-webhook-events.repository';
import { FacebookOauthSessionsRepository } from '../../../common/repositories/facebook-oauth-sessions.repository';
import { IntegrationEncryptionService } from '../common/integration-encryption.service';
import { EnquirySourcesRepository } from '../../../common/repositories/enquiry-sources.repository';



@Module({
  imports: [
    DatabaseModule,
    EnquiriesModule,
    LeadIntegrationsModule,
  ],
  controllers: [
    FacebookWebhookController,
    FacebookOauthController,
  ],
  providers: [
    FacebookWebhookService,
    FacebookLeadService,
    FacebookOauthService,
    FacebookWebhookEventsRepository,
    FacebookOauthSessionsRepository,
    IntegrationEncryptionService,
    EnquirySourcesRepository
  ],
  exports: [
    IntegrationEncryptionService,
  ],
})
export class FacebookIntegrationModule {}