
import { Module } from "@nestjs/common";

import { ItineraryTemplatesController } from "./itinerary-templates.controller";
import { ItineraryTemplatesService } from "./itinerary-templates.service";

import { ItineraryTemplateRepository } from "../../common/repositories/itinerary-template.repository";

@Module({
  controllers: [ItineraryTemplatesController],
  providers: [
    ItineraryTemplatesService,
    ItineraryTemplateRepository,
  ],
  exports: [ItineraryTemplatesService],
})
export class ItineraryTemplatesModule {}
