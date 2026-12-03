
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

import { VehiclesService } from "./vehicles.service";

import {
  CreateVehicleDto,
  UpdateVehicleDto,
  UpdateVehicleStatusDto,
  GetVehiclesQueryDto,
} from "../../common/dto/vehicle.dto";

@Controller("hotels-vehicles/vehicles")
@UseGuards(JwtAuthGuard)
export class VehiclesController {
  constructor(
    private readonly vehiclesService: VehiclesService,
  ) {}

  @Post()
  create(@Body() payload: CreateVehicleDto) {
    return this.vehiclesService.create(payload);
  }

  @Get()
  findAll(@Query() query: GetVehiclesQueryDto) {
    return this.vehiclesService.findAll(query);
  }

  @Get(":id")
  findById(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.vehiclesService.findById(id);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: UpdateVehicleDto,
  ) {
    return this.vehiclesService.update(id, payload);
  }

  @Patch(":id/status")
  updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: UpdateVehicleStatusDto,
  ) {
    return this.vehiclesService.updateStatus(id, payload);
  }

  @Delete(":id")
  delete(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.vehiclesService.delete(id);
  }
}
