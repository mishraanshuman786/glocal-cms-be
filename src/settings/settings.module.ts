import { Module } from '@nestjs/common';
import { IntegrationsModule } from './integrations/integrations.module';
import { QuotationTermsModule } from './quotation-terms/quotation-terms.module';


@Module({
  imports: [IntegrationsModule, QuotationTermsModule],
})
export class SettingsModule {}
