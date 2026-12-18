
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PackagesRepository } from "../common/repositories/packages.repository";

import type {
  ApplyItineraryTemplateDto,
  AssignPackageItineraryDaysDto,
  CopyPackageDto,
  CreatePackageDto,
  GetPackagesDto,
  ReplacePackageTransfersDto,
  UpdatePackageDto,
  UpdatePackageStatusDto,
} from "../common/dto/package.dto";

@Injectable()
export class PackagesService {
  constructor(
    private readonly packagesRepository: PackagesRepository,
  ) {}

  // --------------------------------------------------
  // VALIDATE DESTINATIONS
  // --------------------------------------------------

  private validateDestinations(
    destinations: {
      placeId: string;
      checkInDate: string;
      checkOutDate: string;
    }[],
  ) {
    if (!destinations || destinations.length === 0) {
      throw new BadRequestException(
        "At least one destination is required.",
      );
    }

    let totalNights = 0;

    for (const destination of destinations) {
      const checkIn = Date.parse(
        `${destination.checkInDate}T00:00:00Z`,
      );

      const checkOut = Date.parse(
        `${destination.checkOutDate}T00:00:00Z`,
      );

      if (
        Number.isNaN(checkIn) ||
        Number.isNaN(checkOut) ||
        checkOut <= checkIn
      ) {
        throw new BadRequestException(
          "Every destination must have a valid check-in and check-out date. Check-out must be after check-in.",
        );
      }

      totalNights += Math.round(
        (checkOut - checkIn) / (1000 * 60 * 60 * 24),
      );
    }

    if (totalNights > 364) {
      throw new BadRequestException(
        "Package duration cannot exceed 365 days.",
      );
    }

    return totalNights;
  }

  // --------------------------------------------------
  // VALIDATE PASSENGER ROOMS
  // --------------------------------------------------

  private validatePassengerRooms(
    rooms: {
      roomNumber: number;
      adults: number;
      children: number;
    }[],
  ) {
    if (!rooms || rooms.length === 0) {
      throw new BadRequestException(
        "At least one passenger room is required.",
      );
    }

    const roomNumbers = rooms.map(
      (room) => room.roomNumber,
    );

    if (new Set(roomNumbers).size !== roomNumbers.length) {
      throw new BadRequestException(
        "Duplicate room numbers are not allowed.",
      );
    }

    for (const room of rooms) {
      if (
        room.roomNumber < 1 ||
        room.adults < 1 ||
        room.children < 0
      ) {
        throw new BadRequestException(
          "Each room must have a valid room number, at least one adult, and zero or more children.",
        );
      }
    }
  }

  // --------------------------------------------------
  // CREATE PACKAGE
  // --------------------------------------------------

  async create(payload: CreatePackageDto) {
    this.validateDestinations(payload.destinations);
    this.validatePassengerRooms(payload.passengerRooms);

    const result =
      await this.packagesRepository.create(payload);

    return {
      success: true,
      message: "Package created successfully.",
      data: result,
    };
  }

  // --------------------------------------------------
  // GET ALL PACKAGES
  // --------------------------------------------------

  async findAll(query: GetPackagesDto) {
    const result =
      await this.packagesRepository.findAll(query);

    return {
      success: true,
      message: "Packages fetched successfully.",
      data: result.data,
      pagination: result.pagination,
    };
  }

  // --------------------------------------------------
  // GET PACKAGE BY ID
  // --------------------------------------------------

  async findById(id: string) {
    const result =
      await this.packagesRepository.findById(id);

    if (!result) {
      throw new NotFoundException("Package not found.");
    }

    return {
      success: true,
      message: "Package fetched successfully.",
      data: result,
    };
  }

  // --------------------------------------------------
  // UPDATE PACKAGE
  // --------------------------------------------------

  async update(
    id: string,
    payload: UpdatePackageDto,
  ) {
    const existing =
      await this.packagesRepository.findById(id);

    if (!existing) {
      throw new NotFoundException("Package not found.");
    }

    if (payload.destinations) {
      this.validateDestinations(payload.destinations);
    }

    if (payload.passengerRooms) {
      this.validatePassengerRooms(payload.passengerRooms);
    }

    const result =
      await this.packagesRepository.update(id, payload);

    if (!result) {
      throw new NotFoundException("Package not found.");
    }

    return {
      success: true,
      message: "Package updated successfully.",
      data: result,
    };
  }

  // --------------------------------------------------
  // UPDATE PACKAGE STATUS
  // --------------------------------------------------

  async updateStatus(
    id: string,
    payload: UpdatePackageStatusDto,
  ) {
    const result =
      await this.packagesRepository.updateStatus(
        id,
        payload.status,
      );

    if (!result) {
      throw new NotFoundException("Package not found.");
    }

    return {
      success: true,
      message: "Package status updated successfully.",
      data: result,
    };
  }

  // --------------------------------------------------
  // APPLY ITINERARY TEMPLATE
  // --------------------------------------------------

  async applyItineraryTemplate(
    id: string,
    payload: ApplyItineraryTemplateDto,
  ) {
    const result =
      await this.packagesRepository.applyItineraryTemplate(
        id,
        payload.templateId,
      );

    if (!result) {
      throw new NotFoundException(
        "Package or active itinerary template not found.",
      );
    }

    if ("empty" in result) {
      throw new BadRequestException(
        "The selected itinerary template has no days.",
      );
    }

    if ("durationMismatch" in result) {
      throw new BadRequestException(
        `Package has ${result.durationMismatch.packageDays} days, but the selected template has ${result.durationMismatch.templateDays} days.`,
      );
    }

    if ("invalidTemplateDays" in result) {
      throw new BadRequestException(
        "The itinerary template days must be sequential.",
      );
    }

    if ("invalidItineraryId" in result) {
      throw new BadRequestException(
        `Itinerary ${result.invalidItineraryId} is missing or inactive.`,
      );
    }

    if (result.success) {
      return {
        success: true,
        message: "Package itinerary template applied successfully.",
        data: result.days,
      };
    }

    throw new BadRequestException(
      "Unable to apply itinerary template.",
    );
  }

  // --------------------------------------------------
  // ASSIGN INDIVIDUAL DAY ITINERARIES
  // --------------------------------------------------

  async assignItineraryDays(
    id: string,
    payload: AssignPackageItineraryDaysDto,
  ) {
    const dayNumbers = payload.days.map(
      (day) => day.dayNumber,
    );

    if (new Set(dayNumbers).size !== dayNumbers.length) {
      throw new BadRequestException(
        "Duplicate package day numbers are not allowed.",
      );
    }

    const orderedDays = [...payload.days].sort(
      (a, b) => a.dayNumber - b.dayNumber,
    );

    const result =
      await this.packagesRepository.assignItineraryDays(
        id,
        orderedDays,
      );

    if (!result) {
      throw new NotFoundException("Package not found.");
    }

    if ("invalidDayAssignments" in result) {
      throw new BadRequestException(
        "Please assign exactly one itinerary to every package day in sequence.",
      );
    }

    if ("invalidItineraryId" in result) {
      throw new BadRequestException(
        `Itinerary ${result.invalidItineraryId} is missing or inactive.`,
      );
    }

    if (result.success) {
      return {
        success: true,
        message: "Package day itineraries assigned successfully.",
        data: result.days,
      };
    }

    throw new BadRequestException(
      "Unable to assign package day itineraries.",
    );
  }

  // --------------------------------------------------
  // REPLACE PACKAGE TRANSFERS
  // --------------------------------------------------

  async replaceTransfers(
    id: string,
    payload: ReplacePackageTransfersDto,
  ) {
    const result =
      await this.packagesRepository.replaceTransfers(
        id,
        payload.transfers,
      );

    if (!result) {
      throw new NotFoundException("Package not found.");
    }

    if ("invalidDayNumber" in result) {
      throw new BadRequestException(
        `Transfer day ${result.invalidDayNumber} is outside the package duration.`,
      );
    }

    if (result.success) {
      return {
        success: true,
        message: "Package transfers updated successfully.",
        data: result.transfers,
      };
    }

    throw new BadRequestException(
      "Unable to update package transfers.",
    );
  }

  // --------------------------------------------------
  // COPY PACKAGE
  // --------------------------------------------------

  async copy(
    id: string,
    payload: CopyPackageDto,
  ) {
    const result =
      await this.packagesRepository.copy(
        id,
        payload.title,
      );

    if (!result) {
      throw new NotFoundException("Package not found.");
    }

    return {
      success: true,
      message: "Package copied successfully.",
      data: result,
    };
  }

  // --------------------------------------------------
  // DELETE PACKAGE
  // --------------------------------------------------

  async delete(id: string) {
    const result =
      await this.packagesRepository.delete(id);

    if (!result) {
      throw new NotFoundException("Package not found.");
    }

    return {
      success: true,
      message: "Package deleted successfully.",
      data: result,
    };
  }
}
