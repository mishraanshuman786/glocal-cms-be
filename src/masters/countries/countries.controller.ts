
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

import { CountriesService } from "./countries.service";

import { CreateCountryDto, ListCountriesDto, UpdateCountryDto, UpdateCountryStatusDto } from "../../common/dto/countries.dto";

@Controller("masters/countries")
@UseGuards(JwtAuthGuard)
export class CountriesController {
  constructor(
    private readonly countriesService: CountriesService,
  ) {}

  @Get()
  async findAll(@Query() query: ListCountriesDto) {
    const result = await this.countriesService.findAll(query);

    return {
      success: true,
      message: "Countries retrieved successfully.",
      ...result,
    };
  }

  @Get("summary")
  async getSummary() {
    const summary = await this.countriesService.getSummary();

    return {
      success: true,
      message: "Country summary retrieved successfully.",
      data: summary,
    };
  }

  @Get(":id")
  async findOne(@Param("id", ParseUUIDPipe) id: string) {
    const country = await this.countriesService.findOne(id);

    return {
      success: true,
      message: "Country retrieved successfully.",
      data: country,
    };
  }

  @Post()
  async create(@Body() dto: CreateCountryDto) {
    const country = await this.countriesService.create(dto);

    return {
      success: true,
      message: "Country created successfully.",
      data: country,
    };
  }

  @Patch(":id")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateCountryDto,
  ) {
    const country = await this.countriesService.update(id, dto);

    return {
      success: true,
      message: "Country updated successfully.",
      data: country,
    };
  }

  @Patch(":id/status")
  async updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateCountryStatusDto,
  ) {
    const country = await this.countriesService.updateStatus(
      id,
      dto.isActive,
    );

    return {
      success: true,
      message: "Country status updated successfully.",
      data: country,
    };
  }
}
