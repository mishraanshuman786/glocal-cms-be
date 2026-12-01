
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

import { EnquirySourcesService } from "./enquiry-sources.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";


import { CreateEnquirySourceDto, UpdateEnquirySourceDto, UpdateEnquirySourceStatusDto, GetEnquirySourcesDto } from "../../database/schema/enquiry-source.dto";

@Controller("masters/enquiry-sources")
@UseGuards(JwtAuthGuard)
export class EnquirySourcesController {
  constructor(
    private readonly enquirySourcesService: EnquirySourcesService,
  ) {}

  @Post()
  async create(@Body() dto: CreateEnquirySourceDto) {
    const source = await this.enquirySourcesService.create(dto);

    return {
      success: true,
      message: "Enquiry source created successfully.",
      data: source,
    };
  }

  @Get()
  async findAll(@Query() query: GetEnquirySourcesDto) {
    const result = await this.enquirySourcesService.findAll(query);

    return {
      success: true,
      message: "Enquiry sources fetched successfully.",
      data: result.data,
      pagination: result.pagination,
    };
  }

  @Get(":id")
  async findById(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const source = await this.enquirySourcesService.findById(id);

    return {
      success: true,
      message: "Enquiry source fetched successfully.",
      data: source,
    };
  }

  @Patch(":id")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateEnquirySourceDto,
  ) {
    const source = await this.enquirySourcesService.update(id, dto);

    return {
      success: true,
      message: "Enquiry source updated successfully.",
      data: source,
    };
  }

  @Patch(":id/status")
  async updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateEnquirySourceStatusDto,
  ) {
    const source = await this.enquirySourcesService.updateStatus(
      id,
      dto,
    );

    return {
      success: true,
      message: "Enquiry source status updated successfully.",
      data: source,
    };
  }

  @Delete(":id")
  async delete(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const source = await this.enquirySourcesService.delete(id);

    return {
      success: true,
      message: "Enquiry source deleted successfully.",
      data: source,
    };
  }
}
