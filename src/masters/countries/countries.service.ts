
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";


import { CountriesRepository } from "../../common/repositories/countries.repository";

import { CreateCountryDto, ListCountriesDto, UpdateCountryDto, UpdateCountryStatusDto } from "../../common/dto/countries.dto";

@Injectable()
export class CountriesService {
  constructor(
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

  async create(dto: CreateCountryDto) {
    const existingCountry = await this.countriesRepository.findByName(
      dto.name,
    );

    if (existingCountry) {
      throw new ConflictException(
        "A country with this name already exists.",
      );
    }

    const existingCode = await this.countriesRepository.findByCode(
      dto.countryCode,
    );

    if (existingCode) {
      throw new ConflictException(
        "A country with this code already exists.",
      );
    }

    try {
      return await this.countriesRepository.create(dto);
    } catch (error) {
      if (this.isDatabaseError(error, "23505")) {
        throw new ConflictException(
          "A country with this name or code already exists.",
        );
      }

      throw error;
    }
  }

  async findAll(query: ListCountriesDto) {
  return this.countriesRepository.findAll({
    search: query.search,
    status: query.status,
    page: query.page,
    limit: query.limit,
  });
}

  async findOne(id: string) {
    const country = await this.countriesRepository.findById(id);

    if (!country) {
      throw new NotFoundException("Country not found.");
    }

    return country;
  }

  async update(id: string, dto: UpdateCountryDto) {
    const currentCountry = await this.findOne(id);

    if (
      dto.name === undefined &&
      dto.countryCode === undefined &&
      dto.iso3Code === undefined &&
      dto.phoneCode === undefined
    ) {
      throw new ConflictException(
        "At least one field is required to update the country.",
      );
    }

    const targetName = dto.name ?? currentCountry.name;
    const targetCode = dto.countryCode ?? currentCountry.countryCode;

    const existingName = await this.countriesRepository.findByName(
      targetName,
    );

    if (existingName && existingName.id !== id) {
      throw new ConflictException(
        "A country with this name already exists.",
      );
    }

    const existingCode = await this.countriesRepository.findByCode(
      targetCode,
    );

    if (existingCode && existingCode.id !== id) {
      throw new ConflictException(
        "A country with this code already exists.",
      );
    }

    try {
      const updatedCountry = await this.countriesRepository.update(id, dto);

      if (!updatedCountry) {
        throw new NotFoundException("Country not found.");
      }

      return updatedCountry;
    } catch (error) {
      if (this.isDatabaseError(error, "23505")) {
        throw new ConflictException(
          "A country with this name or code already exists.",
        );
      }

      throw error;
    }
  }

 async updateStatus(
  id: string,
  dto: UpdateCountryStatusDto,
) {
  await this.findOne(id);

  const updatedCountry =
    await this.countriesRepository.updateStatus(
      id,
      dto.status,
    );

  if (!updatedCountry) {
    throw new NotFoundException("Country not found.");
  }

  return updatedCountry;
}

  async getSummary() {
    return this.countriesRepository.getSummary();
  }
}
