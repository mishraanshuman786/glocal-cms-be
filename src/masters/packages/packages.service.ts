
import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PackagesRepository } from "../../common/repositories/packages.repository";

import type {
  CreatePackageDto,
  GetPackagesDto,
  UpdatePackageDto,
  UpdatePackageStatusDto,
} from "../../common/dto/package.dto";

@Injectable()
export class PackagesService {
  constructor(
    private readonly packagesRepository: PackagesRepository,
  ) {}

  async create(payload: CreatePackageDto) {
    const result =
      await this.packagesRepository.create(payload);

    return {
      success: true,
      message: "Package created successfully",
      data: result,
    };
  }

  async findAll(query: GetPackagesDto) {
    const result =
      await this.packagesRepository.findAll(query);

    return {
      success: true,
      message: "Packages fetched successfully",
      data: result.data,
      pagination: result.pagination,
    };
  }

  async findById(id: string) {
    const result =
      await this.packagesRepository.findById(id);

    if (!result) {
      throw new NotFoundException("Package not found");
    }

    return {
      success: true,
      message: "Package fetched successfully",
      data: result,
    };
  }

  async update(id: string, payload: UpdatePackageDto) {
    const existing =
      await this.packagesRepository.findById(id);

    if (!existing) {
      throw new NotFoundException("Package not found");
    }

    const result =
      await this.packagesRepository.update(id, payload);

    return {
      success: true,
      message: "Package updated successfully",
      data: result,
    };
  }

  async updateStatus(
    id: string,
    payload: UpdatePackageStatusDto,
  ) {
    const existing =
      await this.packagesRepository.findById(id);

    if (!existing) {
      throw new NotFoundException("Package not found");
    }

    const result =
      await this.packagesRepository.updateStatus(
        id,
        payload.isActive,
      );

    return {
      success: true,
      message: "Package status updated successfully",
      data: result,
    };
  }

  async delete(id: string) {
    const existing =
      await this.packagesRepository.findById(id);

    if (!existing) {
      throw new NotFoundException("Package not found");
    }

    const result =
      await this.packagesRepository.delete(id);

    return {
      success: true,
      message: "Package deleted successfully",
      data: result,
    };
  }
}
