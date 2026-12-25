import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { QuotationTermsRepository } from "../../common/repositories/quotation-terms.repository";

import type { CreateQuotationTermsTemplateDto, ListQuotationTermsDto , UpdateQuotationTermsTemplateDto, ReplaceQuotationTermsSectionsDto, UpdateQuotationTermsStatusDto} from "../../common/dto/quotation-terms.dto";



@Injectable()
export class QuotationTermsService {
  constructor(
    private readonly repository: QuotationTermsRepository,
  ) {}

  private isDatabaseError(error: unknown, code: string): boolean {
    return (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === code
    );
  }

  async create(dto: CreateQuotationTermsTemplateDto) {
    const existing = await this.repository.findByName(dto.name);

    if (existing) {
      throw new ConflictException(
        "A quotation terms template with this name already exists.",
      );
    }

    try {
      return await this.repository.create(dto);
    } catch (error) {
      if (this.isDatabaseError(error, "23505")) {
        throw new ConflictException(
          "A quotation terms template with this name already exists.",
        );
      }

      throw error;
    }
  }

  async findAll(query: ListQuotationTermsDto) {
    return this.repository.findAll({
      search: query.search,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });
  }

  async findOne(id: string) {
    const template = await this.repository.findDetails(id);

    if (!template) {
      throw new NotFoundException(
        "Quotation terms template not found.",
      );
    }

    return template;
  }

  async update(
    id: string,
    dto: UpdateQuotationTermsTemplateDto,
  ) {
    const current = await this.findOne(id);

    if (
      dto.name === undefined &&
      dto.description === undefined
    ) {
      throw new BadRequestException(
        "At least one field is required to update the template.",
      );
    }

    if (dto.name !== undefined) {
      const existing = await this.repository.findByName(dto.name);

      if (existing && existing.id !== id) {
        throw new ConflictException(
          "A quotation terms template with this name already exists.",
        );
      }
    }

    try {
      return await this.repository.update(id, dto);
    } catch (error) {
      if (this.isDatabaseError(error, "23505")) {
        throw new ConflictException(
          "A quotation terms template with this name already exists.",
        );
      }

      throw error;
    }
  }

  async replaceSections(
    id: string,
    dto: ReplaceQuotationTermsSectionsDto,
  ) {
    await this.findOne(id);

    for (const section of dto.sections) {
      if (!section.title?.trim()) {
        throw new BadRequestException(
          "Every section must have a title.",
        );
      }

      if (!section.content?.trim()) {
        throw new BadRequestException(
          "Every section must have content.",
        );
      }
    }

    return this.repository.replaceSections(id, dto);
  }

  async setDefault(id: string) {
    const template = await this.findOne(id);

    if (template.status !== "ACTIVE") {
      throw new BadRequestException(
        "An inactive template cannot be set as default.",
      );
    }

    return this.repository.setDefault(id);
  }

  async updateStatus(
    id: string,
    dto: UpdateQuotationTermsStatusDto,
  ) {
    await this.findOne(id);

    return this.repository.updateStatus(id, dto.status);
  }

  async delete(id: string) {
    await this.findOne(id);

    const deleted = await this.repository.delete(id);

    if (!deleted) {
      throw new NotFoundException(
        "Quotation terms template not found.",
      );
    }

    return deleted;
  }
}