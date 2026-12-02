import {
  Body,
  Controller,
  Get,
  Param,
  Delete,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { VehicleTypesService } from "./vehicle-types.service";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

import {
  CreateVehicleTypeDto,
  UpdateVehicleTypeDto,
  UpdateVehicleTypeStatusDto,
  GetVehicleTypesDto,
} from "../../common/dto/vehicle-type.dto";

@Controller("masters/vehicle-types")
@UseGuards(JwtAuthGuard)
export class VehicleTypesController {
  constructor(
    private readonly vehicleTypesService: VehicleTypesService,
  ) {}

  @Post()
  async create(
    @Body() dto: CreateVehicleTypeDto,
  ) {
    const vehicleType =
      await this.vehicleTypesService.create(dto);

    return {
      success: true,
      message: "Vehicle type created successfully.",
      data: vehicleType,
    };
  }

  @Get()
  async findAll(
    @Query() query: GetVehicleTypesDto,
  ) {
    const result =
      await this.vehicleTypesService.findAll(query);

    return {
      success: true,
      message: "Vehicle types fetched successfully.",
      data: result.data,
      pagination: result.pagination,
    };
  }

  @Get(":id")
  async findById(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const vehicleType =
      await this.vehicleTypesService.findById(id);

    return {
      success: true,
      message: "Vehicle type fetched successfully.",
      data: vehicleType,
    };
  }

  @Patch(":id")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleTypeDto,
  ) {
    const vehicleType =
      await this.vehicleTypesService.update(id, dto);

    return {
      success: true,
      message: "Vehicle type updated successfully.",
      data: vehicleType,
    };
  }

  @Patch(":id/status")
  async updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleTypeStatusDto,
  ) {
    const vehicleType =
      await this.vehicleTypesService.updateStatus(
        id,
        dto,
      );

    return {
      success: true,
      message: "Vehicle type status updated successfully.",
      data: vehicleType,
    };
  }

  @Delete(":id")
async delete(
  @Param("id", ParseUUIDPipe) id: string,
) {
  const vehicleType =
    await this.vehicleTypesService.delete(id);

  return {
    success: true,
    message: "Vehicle type deleted successfully.",
    data: vehicleType,
  };
}
}