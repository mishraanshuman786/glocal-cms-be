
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

import { PlacesService } from "./places.service";


import { CreatePlaceDto, CreatePlacesBulkDto, ListPlacesDto, UpdatePlaceDto, UpdatePlaceStatusDto } from "../../common/dto/places.dto";

@Controller("masters/places")
@UseGuards(JwtAuthGuard)
export class PlacesController {
  constructor(
    private readonly placesService: PlacesService,
  ) {}

  @Get()
  async findAll(@Query() query: ListPlacesDto) {
    const result = await this.placesService.findAll(query);

    return {
      success: true,
      message: "Places retrieved successfully.",
      ...result,
    };
  }

  @Get("summary")
  async getSummary() {
    const summary = await this.placesService.getSummary();

    return {
      success: true,
      message: "Place summary retrieved successfully.",
      data: summary,
    };
  }

  @Get(":id")
  async findOne(@Param("id", ParseUUIDPipe) id: string) {
    const place = await this.placesService.findOne(id);

    return {
      success: true,
      message: "Place retrieved successfully.",
      data: place,
    };
  }

  @Post()
  async create(@Body() dto: CreatePlaceDto) {
    const place = await this.placesService.create(dto);

    return {
      success: true,
      message: "Place created successfully.",
      data: place,
    };
  }

  @Post("bulk")
  async createMany(@Body() dto: CreatePlacesBulkDto) {
    return this.placesService.createMany(dto);
  }

  @Patch(":id")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlaceDto,
  ) {
    const place = await this.placesService.update(id, dto);

    return {
      success: true,
      message: "Place updated successfully.",
      data: place,
    };
  }

  @Patch(":id/status")
  async updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlaceStatusDto,
  ) {
    const place = await this.placesService.updateStatus(
      id,
      dto.isActive,
    );

    return {
      success: true,
      message: "Place status updated successfully.",
      data: place,
    };
  }

  @Delete(":id")
  async delete(@Param("id", ParseUUIDPipe) id: string) {
    const place = await this.placesService.delete(id);

    return {
      success: true,
      message: "Place deleted successfully.",
      data: place,
    };
  }
}
