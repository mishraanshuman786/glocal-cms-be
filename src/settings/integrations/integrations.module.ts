import { Module } from "@nestjs/common";

import { FacebookIntegrationModule } from "./facebook/facebook-integration.module";
import { LeadIntegrationsModule } from "./lead-integrations/lead-integrations.module";

@Module({
  imports: [
    FacebookIntegrationModule,
    LeadIntegrationsModule,
  ],
})
export class IntegrationsModule {}