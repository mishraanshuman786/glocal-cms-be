
import {
  BadRequestException,
  Injectable,
} from "@nestjs/common";

import { ItineraryTemplateRepository } from "../../common/repositories/itinerary-template.repository";

import {
  CreateItineraryTemplateDto,
  ListItineraryTemplatesDto,
  UpdateItineraryTemplateDto,
} from "../../common/dto/itinerary-template.dto";

@Injectable()
export class ItineraryTemplatesService {
  constructor(
    private readonly itineraryTemplateRepository: ItineraryTemplateRepository,
  ) {}

  async findAll(query: ListItineraryTemplatesDto) {
    return this.itineraryTemplateRepository.findAll({
      search: query.search,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });
  }

  async findById(id: string) {
    return this.itineraryTemplateRepository.findById(id);
  }

  async create(
    dto: CreateItineraryTemplateDto,
    userId: string,
  ) {
    const title = dto.title.trim();

    if (!title) {
      throw new BadRequestException(
        "Template title is required",
      );
    }

    if (!dto.days?.length) {
      throw new BadRequestException(
        "At least one day itinerary is required",
      );
    }

    return this.itineraryTemplateRepository.create({
      title,
      description: dto.description?.trim() || undefined,
      status: dto.status,
      createdBy: userId,
      days: dto.days.map((day) => ({
        itineraryId: day.itineraryId,
      })),
    });
  }

  async update(
    id: string,
    dto: UpdateItineraryTemplateDto,
    userId: string,
  ) {
    if (
      dto.title !== undefined &&
      !dto.title.trim()
    ) {
      throw new BadRequestException(
        "Template title cannot be empty",
      );
    }

    if (dto.days !== undefined && !dto.days.length) {
      throw new BadRequestException(
        "A template must contain at least one day",
      );
    }

    return this.itineraryTemplateRepository.update(id, {
      title: dto.title?.trim(),
      description:
        dto.description !== undefined
          ? dto.description.trim() || null
          : undefined,
      updatedBy: userId,
      days: dto.days?.map((day) => ({
        itineraryId: day.itineraryId,
      })),
    });
  }

  async updateStatus(
    id: string,
    status: "ACTIVE" | "INACTIVE",
    userId: string,
  ) {
    return this.itineraryTemplateRepository.updateStatus(
      id,
      status,
      userId,
    );
  }

  async copy(
    id: string,
    title: string,
    userId: string,
  ) {
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      throw new BadRequestException(
        "Template title is required",
      );
    }

    return this.itineraryTemplateRepository.copy(
      id,
      trimmedTitle,
      userId,
    );
  }

  async delete(id: string) {
    return this.itineraryTemplateRepository.delete(id);
  }
}
