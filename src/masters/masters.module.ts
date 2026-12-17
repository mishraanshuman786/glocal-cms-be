import { Module } from "@nestjs/common";
import { ItineraryModule } from "./itinerary/itinerary.module";
import { StatesModule } from "./states/states.module";
import { DistrictsModule } from "./districts/districts.module";
import { EnquiryTypesModule } from "./enquiry-types/enquiry-types.module";
import { EnquiryCategoriesModule } from "./enquiry-categories/enquiry-categories.module";
import { EnquirySourcesModule } from "./enquiry-sources/enquiry-sources.module";
import { VehicleTypesModule } from "./vehicle-types/vehicle-types.module";
import { MealPlansModule } from "./meal-plans/meal-plans.module";

import { CountriesModule } from "./countries/countries.module";
import { PlacesModule } from "./places/places.module";
import { ItineraryTemplatesModule } from "./itinerary-templates/itinerary-templates.module";
@Module({
imports:[ItineraryModule, StatesModule, DistrictsModule, EnquiryTypesModule, EnquiryCategoriesModule, EnquirySourcesModule, VehicleTypesModule, MealPlansModule, CountriesModule, PlacesModule, ItineraryTemplatesModule]
})
export class MastersModule{}