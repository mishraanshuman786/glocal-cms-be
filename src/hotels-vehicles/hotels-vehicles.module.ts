import { Module } from "@nestjs/common";
import { HotelsModule } from "./hotel-management/hotels.module";
import { VehiclesModule } from "./vehicle-travel/vehicles.module";
@Module({
imports:[HotelsModule, VehiclesModule]
})
export class HotelsVehiclesModule{}