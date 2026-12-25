import { Module } from "@nestjs/common";

import { QuotationTermsController } from "./quotation-terms.controller";
import { QuotationTermsService } from "./quotation-terms.service";

import { QuotationTermsRepository } from "../../common/repositories/quotation-terms.repository";

@Module({
  controllers: [QuotationTermsController],
  providers: [
    QuotationTermsService,
    QuotationTermsRepository,
  ],
})
export class QuotationTermsModule {}