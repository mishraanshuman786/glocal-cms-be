import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

import { QuotationTermsService } from "./quotation-terms.service";

import {
  CreateQuotationTermsTemplateDto,
  ListQuotationTermsDto,
  UpdateQuotationTermsTemplateDto,
  ReplaceQuotationTermsSectionsDto,
  UpdateQuotationTermsStatusDto,
} from "../../common/dto/quotation-terms.dto";

@Controller("quotation-terms/templates")
@UseGuards(JwtAuthGuard)
export class QuotationTermsController {
  constructor(
    private readonly quotationTermsService: QuotationTermsService,
  ) {}

  @Get()
  async findAll(@Query() query: ListQuotationTermsDto) {
    const result = await this.quotationTermsService.findAll(query);

    return {
      success: true,
      message: "Quotation terms templates retrieved successfully.",
      ...result,
    };
  }

  @Get(":id")
  async findOne(@Param("id", ParseUUIDPipe) id: string) {
    const template = await this.quotationTermsService.findOne(id);

    return {
      success: true,
      message: "Quotation terms template retrieved successfully.",
      data: template,
    };
  }

  @Post()
  async create(@Body() dto: CreateQuotationTermsTemplateDto) {
    const template = await this.quotationTermsService.create(dto);

    return {
      success: true,
      message: "Quotation terms template created successfully.",
      data: template,
    };
  }

  @Patch(":id")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuotationTermsTemplateDto,
  ) {
    const template = await this.quotationTermsService.update(id, dto);

    return {
      success: true,
      message: "Quotation terms template updated successfully.",
      data: template,
    };
  }

  @Put(":id/sections")
  async replaceSections(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: ReplaceQuotationTermsSectionsDto,
  ) {
    const sections =
      await this.quotationTermsService.replaceSections(id, dto);

    return {
      success: true,
      message: "Quotation terms sections saved successfully.",
      data: sections,
    };
  }

  @Patch(":id/default")
  async setDefault(@Param("id", ParseUUIDPipe) id: string) {
    const template = await this.quotationTermsService.setDefault(id);

    return {
      success: true,
      message: "Default quotation terms template updated successfully.",
      data: template,
    };
  }

  @Patch(":id/status")
  async updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateQuotationTermsStatusDto,
  ) {
    const template =
      await this.quotationTermsService.updateStatus(id, dto);

    return {
      success: true,
      message: "Quotation terms template status updated successfully.",
      data: template,
    };
  }

  @Delete(":id")
  async delete(@Param("id", ParseUUIDPipe) id: string) {
    await this.quotationTermsService.delete(id);

    return {
      success: true,
      message: "Quotation terms template deleted successfully.",
    };
  }
}