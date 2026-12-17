
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { VehiclesRepository } from "../../common/repositories/vehicles.repository";

import {
  CreateVehicleDto,
  UpdateVehicleDto,
  UpdateVehicleStatusDto,
  GetVehiclesQueryDto,
} from "../../common/dto/vehicle.dto";

@Injectable()
export class VehiclesService {
  constructor(
    private readonly vehiclesRepository: VehiclesRepository,
  ) {}

  async create(payload: CreateVehicleDto) {
    const vehicleTypeExists =
      await this.vehiclesRepository.vehicleTypeExists(
        payload.vehicleTypeId,
      );

    if (!vehicleTypeExists) {
      throw new BadRequestException(
        "Selected vehicle type does not exist",
      );
    }

    const placeExists = await this.vehiclesRepository.placeExists(
      payload.placeId,
    );

    if (!placeExists) {
      throw new BadRequestException(
        "Selected place does not exist or is inactive",
      );
    }

    const vehicleNumberExists =
      await this.vehiclesRepository.vehicleNumberExists(
        payload.vehicleNumber,
      );

    if (vehicleNumberExists) {
      throw new ConflictException(
        "Vehicle with this registration number already exists",
      );
    }

    const vehicle = await this.vehiclesRepository.create(payload);

    return {
      success: true,
      message: "Vehicle created successfully",
      data: vehicle,
    };
  }

  async findAll(query: GetVehiclesQueryDto) {
    const result = await this.vehiclesRepository.findAll(query);

    return {
      success: true,
      message: "Vehicles fetched successfully",
      ...result,
    };
  }

  async findById(id: string) {
    const vehicle = await this.vehiclesRepository.findById(id);

    if (!vehicle) {
      throw new NotFoundException("Vehicle not found");
    }

    return {
      success: true,
      message: "Vehicle details fetched successfully",
      data: vehicle,
    };
  }

  async update(id: string, payload: UpdateVehicleDto) {
    const existingVehicle =
      await this.vehiclesRepository.findById(id);

    if (!existingVehicle) {
      throw new NotFoundException("Vehicle not found");
    }

    if (payload.vehicleTypeId !== undefined) {
      const vehicleTypeExists =
        await this.vehiclesRepository.vehicleTypeExists(
          payload.vehicleTypeId,
        );

      if (!vehicleTypeExists) {
        throw new BadRequestException(
          "Selected vehicle type does not exist",
        );
      }
    }

    if (payload.placeId !== undefined) {
      const placeExists =
        await this.vehiclesRepository.placeExists(
          payload.placeId,
        );

      if (!placeExists) {
        throw new BadRequestException(
          "Selected place does not exist or is inactive",
        );
      }
    }

    if (payload.vehicleNumber !== undefined) {
      const vehicleNumberExists =
        await this.vehiclesRepository.vehicleNumberExists(
          payload.vehicleNumber,
          id,
        );

      if (vehicleNumberExists) {
        throw new ConflictException(
          "Vehicle with this registration number already exists",
        );
      }
    }

    const vehicle = await this.vehiclesRepository.update(
      id,
      payload,
    );

    return {
      success: true,
      message: "Vehicle updated successfully",
      data: vehicle,
    };
  }

  async updateStatus(
    id: string,
    payload: UpdateVehicleStatusDto,
  ) {
    const existingVehicle =
      await this.vehiclesRepository.findById(id);

    if (!existingVehicle) {
      throw new NotFoundException("Vehicle not found");
    }

    const vehicle = await this.vehiclesRepository.updateStatus(
      id,
      payload.isActive,
    );

    return {
      success: true,
      message: `Vehicle ${
        payload.isActive ? "activated" : "deactivated"
      } successfully`,
      data: vehicle,
    };
  }

  async delete(id: string) {
    const existingVehicle =
      await this.vehiclesRepository.findById(id);

    if (!existingVehicle) {
      throw new NotFoundException("Vehicle not found");
    }

    const vehicle = await this.vehiclesRepository.delete(id);

    return {
      success: true,
      message: "Vehicle deleted successfully",
      data: vehicle,
    };
  }
}
