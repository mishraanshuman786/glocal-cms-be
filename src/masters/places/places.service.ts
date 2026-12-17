
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PlacesRepository } from "../../common/repositories/places.repository";
import { CountriesRepository } from "../../common/repositories/countries.repository";
import { CreatePlaceDto, ListPlacesDto, UpdatePlaceDto, CreatePlacesBulkDto } from "../../common/dto/places.dto";


@Injectable()
export class PlacesService {
  constructor(
    private readonly placesRepository: PlacesRepository,
    private readonly countriesRepository: CountriesRepository,
  ) {}

  private isDatabaseError(error: unknown, code: string): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === code
    );
  }

  async create(dto: CreatePlaceDto) {
    const country = await this.countriesRepository.findById(dto.countryId);

    if (!country) {
      throw new NotFoundException("Country not found.");
    }

    if (!country.isActive) {
      throw new BadRequestException(
        "Cannot create a place under an inactive country.",
      );
    }

    const existingPlace = await this.placesRepository.findByName(
      dto.name,
      dto.countryId,
    );

    if (existingPlace) {
      throw new ConflictException(
        "A place with this name already exists in this country.",
      );
    }

    try {
      return await this.placesRepository.create(dto);
    } catch (error) {
      if (this.isDatabaseError(error, "23505")) {
        throw new ConflictException(
          "A place with this name already exists in this country.",
        );
      }

      throw error;
    }
  }

  async createMany(dto: CreatePlacesBulkDto) {
    const country = await this.countriesRepository.findById(dto.countryId);

    if (!country) {
      throw new NotFoundException("Country not found.");
    }

    if (!country.isActive) {
      throw new BadRequestException(
        "Cannot create places under an inactive country.",
      );
    }

    const normalizedNames = dto.places.map((item) =>
      item.name.trim(),
    );

    const uniqueNames = new Set(
      normalizedNames.map((name:string) => name.toLowerCase()),
    );

    if (uniqueNames.size !== normalizedNames.length) {
      throw new BadRequestException(
        "Duplicate place names are not allowed in the same request.",
      );
    }

    for (const item of dto.places) {
      const existingPlace = await this.placesRepository.findByName(
        item.name,
        dto.countryId,
      );

      if (existingPlace) {
        throw new ConflictException(
          `The place "${item.name}" already exists in this country.`,
        );
      }
    }

    try {
      const places = await this.placesRepository.createMany(
        dto.countryId,
        dto.places,
      );

      return {
        success: true,
        message: "Places created successfully.",
        data: places,
      };
    } catch (error) {
      if (this.isDatabaseError(error, "23505")) {
        throw new ConflictException(
          "One or more places already exist in this country.",
        );
      }

      throw error;
    }
  }

  async findAll(query: ListPlacesDto) {
    if (query.countryId) {
      const country = await this.countriesRepository.findById(
        query.countryId,
      );

      if (!country) {
        throw new NotFoundException("Country not found.");
      }
    }

    return this.placesRepository.findAll({
      search: query.search,
      countryId: query.countryId,
      type: query.type,
      isActive: query.isActive,
      page: query.page,
      limit: query.limit,
    });
  }

  async findOne(id: string) {
    const place = await this.placesRepository.findById(id);

    if (!place) {
      throw new NotFoundException("Place not found.");
    }

    return place;
  }

  async update(id: string, dto: UpdatePlaceDto) {
    const currentPlace = await this.findOne(id);

    if (
      dto.name === undefined &&
      dto.countryId === undefined &&
      dto.type === undefined &&
      dto.isActive === undefined
    ) {
      throw new BadRequestException(
        "At least one field is required to update the place.",
      );
    }

    const targetCountryId = dto.countryId ?? currentPlace.countryId;
    const targetName = dto.name ?? currentPlace.name;

    if (dto.countryId !== undefined) {
      const country = await this.countriesRepository.findById(
        dto.countryId,
      );

      if (!country) {
        throw new NotFoundException("Country not found.");
      }

      if (!country.isActive) {
        throw new BadRequestException(
          "Cannot assign a place to an inactive country.",
        );
      }
    }

    const existingPlace = await this.placesRepository.findByName(
      targetName,
      targetCountryId,
    );

    if (existingPlace && existingPlace.id !== id) {
      throw new ConflictException(
        "A place with this name already exists in this country.",
      );
    }

    try {
      const updatedPlace = await this.placesRepository.update(id, dto);

      if (!updatedPlace) {
        throw new NotFoundException("Place not found.");
      }

      return updatedPlace;
    } catch (error) {
      if (this.isDatabaseError(error, "23505")) {
        throw new ConflictException(
          "A place with this name already exists in this country.",
        );
      }

      throw error;
    }
  }

  async updateStatus(id: string, isActive: boolean) {
    await this.findOne(id);

    const updatedPlace = await this.placesRepository.updateStatus(
      id,
      isActive,
    );

    if (!updatedPlace) {
      throw new NotFoundException("Place not found.");
    }

    return updatedPlace;
  }

  async delete(id: string) {
    await this.findOne(id);

    try {
      const deletedPlace = await this.placesRepository.delete(id);

      if (!deletedPlace) {
        throw new NotFoundException("Place not found.");
      }

      return deletedPlace;
    } catch (error) {
      if (this.isDatabaseError(error, "23503")) {
        throw new ConflictException(
          "This place cannot be deleted because it is being used by other records.",
        );
      }

      throw error;
    }
  }

  async getSummary() {
    return this.placesRepository.getSummary();
  }
}
