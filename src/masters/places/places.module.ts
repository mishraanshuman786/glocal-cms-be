
import { Module } from "@nestjs/common";

import { PlacesController } from "./places.controller";
import { PlacesService } from "./places.service";

import { PlacesRepository } from "../../common/repositories/places.repository";
import { CountriesRepository } from "../../common/repositories/countries.repository";

@Module({
  controllers: [PlacesController],
  providers: [
    PlacesService,
    PlacesRepository,
    CountriesRepository,
  ],
  exports: [PlacesService, PlacesRepository],
})
export class PlacesModule {}
