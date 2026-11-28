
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
  UseGuards
} from "@nestjs/common";

import { EnquiryCategoriesService } from "./enquiry-categories.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CreateEnquiryCategoryDto, UpdateEnquiryCategoryDto, UpdateEnquiryCategoryStatusDto, GetEnquiryCategoriesDto } from "../../common/dto/enquiry-category.dto";


@Controller("masters/enquiry-categories")
@UseGuards(JwtAuthGuard)
export class EnquiryCategoriesController {
  constructor(
    private readonly enquiryCategoriesService: EnquiryCategoriesService,
  ) {}

  @Post()
  async create(@Body() payload: CreateEnquiryCategoryDto) {
    const category =
      await this.enquiryCategoriesService.create(payload);

    return {
      success: true,
      message: "Enquiry category created successfully",
      data: category,
    };
  }

  @Get()
  async findAll(@Query() query: GetEnquiryCategoriesDto) {
    const result =
      await this.enquiryCategoriesService.findAll(query);

    return {
      success: true,
      message: "Enquiry categories fetched successfully",
      data: result.data,
      pagination: result.pagination,
    };
  }

  @Get(":id")
  async findById(
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    const category =
      await this.enquiryCategoriesService.findById(id);

    return {
      success: true,
      message: "Enquiry category fetched successfully",
      data: category,
    };
  }

  @Patch(":id")
  async update(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() payload: UpdateEnquiryCategoryDto,
  ) {
    const category =
      await this.enquiryCategoriesService.update(id, payload);

    return {
      success: true,
      message: "Enquiry category updated successfully",
      data: category,
    };
  }

  @Patch(":id/status")
  async updateStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() payload: UpdateEnquiryCategoryStatusDto,
  ) {
    const category =
      await this.enquiryCategoriesService.updateStatus(
        id,
        payload,
      );

    return {
      success: true,
      message: "Enquiry category status updated successfully",
      data: category,
    };
  }

  @Delete(":id")
  async delete(
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    const category =
      await this.enquiryCategoriesService.delete(id);

    return {
      success: true,
      message: "Enquiry category deleted successfully",
      data: category,
    };
  }
}
