
import { Module } from "@nestjs/common";

import { DatabaseModule } from "../../../database/database.module";

import { GoogleAdsOauthController } from "./google-ads-oauth.controller";
import { GoogleAdsOauthService } from "./google-ads-oauth.service";
import { GoogleAdsApiService } from "./google-ads-api.service";
import { GoogleAdsOauthSessionsRepository } from "../../../common/repositories/google-ads-oauth-sessions.repository";
import { IntegrationEncryptionService } from "../common/integration-encryption.service";

@Module({
  imports: [DatabaseModule],
  controllers: [GoogleAdsOauthController],
  providers: [
    GoogleAdsOauthService,
    GoogleAdsApiService,
    GoogleAdsOauthSessionsRepository,
    IntegrationEncryptionService,
  ],
  exports: [GoogleAdsApiService, IntegrationEncryptionService],
})
export class GoogleAdsIntegrationModule {}
