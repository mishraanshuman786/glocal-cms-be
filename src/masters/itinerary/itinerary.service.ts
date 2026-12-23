
import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';

import { ItineraryRepository } from '../../common/repositories/itinerary.repository';

import {
  CreateItineraryDto,
  ListItinerariesDto,
  UpdateItineraryDto,
} from '../../common/dto/itinerary.dto';

@Injectable()
export class ItineraryService {
  constructor(
    private readonly itineraryRepository: ItineraryRepository,
  ) {}

  async findAll(query: ListItinerariesDto) {
    return this.itineraryRepository.findAll({
      search: query.search,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });
  }

  async findById(id: string) {
    return this.itineraryRepository.findById(id);
  }

  async create(dto: CreateItineraryDto, userId: string) {
    const title = dto.title.trim();

    if (!title) {
      throw new BadRequestException(
        'Itinerary title is required',
      );
    }

    const activities = dto.activities.map((activity) => {
      const activityTitle = activity.title.trim();

      if (!activityTitle) {
        throw new BadRequestException(
          'Activity title is required',
        );
      }

      return {
        title: activityTitle,
        description: activity.description?.trim() || undefined,
        startTime: activity.startTime,
        endTime: activity.endTime,
      };
    });

    return this.itineraryRepository.create({
      title,
      description: dto.description?.trim() || undefined,
      status: dto.status,
      countryId: dto.countryId,
      placeIds: dto.placeIds,
      createdBy: userId,
      activities,
    });
  }

  async update(
    id: string,
    dto: UpdateItineraryDto,
    userId: string,
  ) {
    if (
      dto.title !== undefined &&
      !dto.title.trim()
    ) {
      throw new BadRequestException(
        'Itinerary title cannot be empty',
      );
    }

    const locationProvided =
      dto.countryId !== undefined ||
      dto.placeIds !== undefined;

    if (
      locationProvided &&
      (dto.countryId === undefined ||
        dto.placeIds === undefined)
    ) {
      throw new BadRequestException(
        'countryId and placeIds must be provided together',
      );
    }

    const activities = dto.activities?.map((activity) => {
      const activityTitle = activity.title.trim();

      if (!activityTitle) {
        throw new BadRequestException(
          'Activity title is required',
        );
      }

      return {
        title: activityTitle,
        description: activity.description?.trim() || undefined,
        startTime: activity.startTime,
        endTime: activity.endTime,
      };
    });

    return this.itineraryRepository.update(id, {
      title: dto.title?.trim(),
      description:
        dto.description !== undefined
          ? dto.description.trim()
          : undefined,
      countryId: dto.countryId,
      placeIds: dto.placeIds,
      updatedBy: userId,
      activities,
    });
  }

  async updateStatus(
    id: string,
    status: 'ACTIVE' | 'INACTIVE',
    userId: string,
  ) {
    return this.itineraryRepository.updateStatus(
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
        'Itinerary title is required',
      );
    }

    return this.itineraryRepository.copy(
      id,
      trimmedTitle,
      userId,
    );
  }
}
