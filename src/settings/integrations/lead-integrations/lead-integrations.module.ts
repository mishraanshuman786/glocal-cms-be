import { Module } from "@nestjs/common";

import { LeadIntegrationsController } from "./lead-integrations.controller";
import { LeadIntegrationsService } from "./lead-integrations.service";

import { LeadIntegrationsRepository } from "../../../common/repositories/lead-integrations.repository";

@Module({
  controllers: [LeadIntegrationsController],
  providers: [
    LeadIntegrationsService,
    LeadIntegrationsRepository,
  ],
  exports: [
    LeadIntegrationsRepository,
    LeadIntegrationsService,
  ],
})
export class LeadIntegrationsModule {}