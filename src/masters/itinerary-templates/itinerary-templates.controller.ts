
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
  Req,
  UseGuards,
} from "@nestjs/common";

import type { Request } from "express";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

import { ItineraryTemplatesService } from "./itinerary-templates.service";

import {
  CreateItineraryTemplateDto,
  ListItineraryTemplatesDto,
  UpdateItineraryTemplateDto,
  UpdateItineraryTemplateStatusDto,
  CopyItineraryTemplateDto,
} from "../../common/dto/itinerary-template.dto";

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    roleId: string;
    roleName: string;
  };
}

@Controller("masters/itinerary-templates")
@UseGuards(JwtAuthGuard)
export class ItineraryTemplatesController {
  constructor(
    private readonly itineraryTemplatesService: ItineraryTemplatesService,
  ) {}

  @Get()
  async findAll(
    @Query() query: ListItineraryTemplatesDto,
  ) {
    const result =
      await this.itineraryTemplatesService.findAll(query);

    return {
      success: true,
      message: "Itinerary templates retrieved successfully",
      ...result,
    };
  }

  @Get(":id")
  async findById(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const template =
      await this.itineraryTemplatesService.findById(id);

    return {
      success: true,
      message: "Itinerary template retrieved successfully",
      data: template,
    };
  }

  @Post()
  async create(
    @Body() dto: CreateItineraryTemplateDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const template =
      await this.itineraryTemplatesService.create(
        dto,
        request.user.id,
      );

    return {
      success: true,
      message: "Itinerary template created successfully",
      data: template,
    };
  }

  @Patch(":id")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateItineraryTemplateDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const template =
      await this.itineraryTemplatesService.update(
        id,
        dto,
        request.user.id,
      );

    return {
      success: true,
      message: "Itinerary template updated successfully",
      data: template,
    };
  }

  @Patch(":id/status")
  async updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateItineraryTemplateStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const template =
      await this.itineraryTemplatesService.updateStatus(
        id,
        dto.status,
        request.user.id,
      );

    return {
      success: true,
      message: "Itinerary template status updated successfully",
      data: template,
    };
  }

  @Post(":id/copy")
  async copy(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: CopyItineraryTemplateDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const template =
      await this.itineraryTemplatesService.copy(
        id,
        dto.title,
        request.user.id,
      );

    return {
      success: true,
      message: "Itinerary template copied successfully",
      data: template,
    };
  }

  @Delete(":id")
  async delete(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const result =
      await this.itineraryTemplatesService.delete(id);

    return {
      success: true,
      message: "Itinerary template deleted successfully",
      data: result,
    };
  }
}
