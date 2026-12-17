
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { HotelsRepository } from "../../common/repositories/hotels.repository";

import {
  CreateHotelDto,
  UpdateHotelDto,
  UpdateHotelStatusDto,
  GetHotelsQueryDto,
} from "../../common/dto/hotel.dto";

@Injectable()
export class HotelsService {
  constructor(
    private readonly hotelsRepository: HotelsRepository,
  ) {}

  async create(payload: CreateHotelDto) {
    const placeExists = await this.hotelsRepository.placeExists(
      payload.placeId,
    );

    if (!placeExists) {
      throw new BadRequestException(
        "Selected place does not exist or is inactive",
      );
    }

    const hotel = await this.hotelsRepository.create(payload);

    return {
      success: true,
      message: "Hotel created successfully",
      data: hotel,
    };
  }

  async findAll(query: GetHotelsQueryDto) {
    const result = await this.hotelsRepository.findAll(query);

    return {
      success: true,
      message: "Hotels fetched successfully",
      ...result,
    };
  }

  async findById(id: string) {
    const hotel = await this.hotelsRepository.findById(id);

    if (!hotel) {
      throw new NotFoundException("Hotel not found");
    }

    return {
      success: true,
      message: "Hotel details fetched successfully",
      data: hotel,
    };
  }

  async update(id: string, payload: UpdateHotelDto) {
    const existingHotel = await this.hotelsRepository.findById(id);

    if (!existingHotel) {
      throw new NotFoundException("Hotel not found");
    }

    if (payload.placeId !== undefined) {
      const placeExists = await this.hotelsRepository.placeExists(
        payload.placeId,
      );

      if (!placeExists) {
        throw new BadRequestException(
          "Selected place does not exist or is inactive",
        );
      }
    }

    const hotel = await this.hotelsRepository.update(id, payload);

    return {
      success: true,
      message: "Hotel updated successfully",
      data: hotel,
    };
  }

  async updateStatus(
    id: string,
    payload: UpdateHotelStatusDto,
  ) {
    const existingHotel = await this.hotelsRepository.findById(id);

    if (!existingHotel) {
      throw new NotFoundException("Hotel not found");
    }

    const hotel = await this.hotelsRepository.updateStatus(
      id,
      payload.isActive,
    );

    return {
      success: true,
      message: `Hotel ${
        payload.isActive ? "activated" : "deactivated"
      } successfully`,
      data: hotel,
    };
  }

  async delete(id: string) {
    const existingHotel = await this.hotelsRepository.findById(id);

    if (!existingHotel) {
      throw new NotFoundException("Hotel not found");
    }

    const hotel = await this.hotelsRepository.delete(id);

    return {
      success: true,
      message: "Hotel deleted successfully",
      data: hotel,
    };
  }
}
