
import { Module } from "@nestjs/common";

import { VehiclesController } from "./vehicles.controller";
import { VehiclesService } from "./vehicles.service";
import { VehiclesRepository } from "../../common/repositories/vehicles.repository";

@Module({
  controllers: [VehiclesController],
  providers: [
    VehiclesService,
    VehiclesRepository,
  ],
  exports: [VehiclesService],
})
export class VehiclesModule {}
