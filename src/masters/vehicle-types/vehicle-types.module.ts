import { Module } from "@nestjs/common";

import { VehicleTypesController } from "./vehicle-types.controller";
import { VehicleTypesService } from "./vehicle-types.service";
import { VehicleTypesRepository } from "../../common/repositories/vehicle-types.repository";

@Module({
  controllers: [VehicleTypesController],
  providers: [
    VehicleTypesService,
    VehicleTypesRepository,
  ],
  exports: [VehicleTypesService],
})
export class VehicleTypesModule {}