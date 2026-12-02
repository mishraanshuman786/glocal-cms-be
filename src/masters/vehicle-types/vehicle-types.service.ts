import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { VehicleTypesRepository } from "../../common/repositories/vehicle-types.repository";

import type {
  CreateVehicleTypeDto,
  GetVehicleTypesDto,
  UpdateVehicleTypeDto,
  UpdateVehicleTypeStatusDto,
} from "../../common/dto/vehicle-type.dto";

@Injectable()
export class VehicleTypesService {
  constructor(
    private readonly vehicleTypesRepository: VehicleTypesRepository,
  ) {}

  async findAll(query: GetVehicleTypesDto) {
    return this.vehicleTypesRepository.findAll(query);
  }

  async findById(id: string) {
    const vehicleType =
      await this.vehicleTypesRepository.findById(id);

    if (!vehicleType) {
      throw new NotFoundException(
        "Vehicle type not found.",
      );
    }

    return vehicleType;
  }

  async create(payload: CreateVehicleTypeDto) {
    const existingVehicleType =
      await this.vehicleTypesRepository.findByName(
        payload.name,
      );

    if (existingVehicleType) {
      throw new ConflictException(
        "A vehicle type with this name already exists.",
      );
    }

    try {
      return await this.vehicleTypesRepository.create(
        payload,
      );
    } catch (error) {
      this.handleDuplicateError(error);
    }
  }

  async update(
    id: string,
    payload: UpdateVehicleTypeDto,
  ) {
    await this.findById(id);

    if (payload.name) {
      const existingVehicleType =
        await this.vehicleTypesRepository.findByName(
          payload.name,
          id,
        );

      if (existingVehicleType) {
        throw new ConflictException(
          "A vehicle type with this name already exists.",
        );
      }
    }

    try {
      const updatedVehicleType =
        await this.vehicleTypesRepository.update(
          id,
          payload,
        );

      if (!updatedVehicleType) {
        throw new NotFoundException(
          "Vehicle type not found.",
        );
      }

      return updatedVehicleType;
    } catch (error) {
      this.handleDuplicateError(error);
    }
  }

  async updateStatus(
    id: string,
    payload: UpdateVehicleTypeStatusDto,
  ) {
    await this.findById(id);

    const updatedVehicleType =
      await this.vehicleTypesRepository.updateStatus(
        id,
        payload.isActive,
      );

    if (!updatedVehicleType) {
      throw new NotFoundException(
        "Vehicle type not found.",
      );
    }

    return updatedVehicleType;
  }

  async delete(id: string) {
  await this.findById(id);

  const deletedVehicleType =
    await this.vehicleTypesRepository.delete(id);

  if (!deletedVehicleType) {
    throw new NotFoundException(
      "Vehicle type not found.",
    );
  }

  return deletedVehicleType;
}

  private handleDuplicateError(error: unknown): never {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new ConflictException(
        "A vehicle type with this name already exists.",
      );
    }

    throw error;
  }
}