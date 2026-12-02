import { Module } from "@nestjs/common";
import { ItineraryModule } from "./itinerary/itinerary.module";
import { StatesModule } from "./states/states.module";
import { DistrictsModule } from "./districts/districts.module";
import { EnquiryTypesModule } from "./enquiry-types/enquiry-types.module";
import { EnquiryCategoriesModule } from "./enquiry-categories/enquiry-categories.module";
import { EnquirySourcesModule } from "./enquiry-sources/enquiry-sources.module";
import { VehicleTypesModule } from "./vehicle-types/vehicle-types.module";
import { MealPlansModule } from "./meal-plans/meal-plans.module";
import { PackagesModule } from "./packages/packages.module";
@Module({
imports:[ItineraryModule, StatesModule, DistrictsModule, EnquiryTypesModule, EnquiryCategoriesModule, EnquirySourcesModule, VehicleTypesModule, MealPlansModule, PackagesModule]
})
export class MastersModule{}