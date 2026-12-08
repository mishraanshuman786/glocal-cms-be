
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { eq } from 'drizzle-orm';

import { EnquiriesRepository } from '../common/repositories/enquiries.repository';
import { DatabaseService } from '../database/database.service';

import {
  enquirySources,
  districts,
  states,
} from '../database/schema';

import {
  CreateEnquiryDto,
  UpdateEnquiryDto,
  EnquiryQueryDto,
  UpdateEnquiryStatusDto,
} from '../common/dto/enquiry.dto';

@Injectable()
export class EnquiriesService {
  constructor(
    private readonly enquiriesRepository: EnquiriesRepository,
    private readonly database: DatabaseService,
  ) {}

  private generateEnquiryNumber(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const suffix = randomBytes(4).toString('hex').toUpperCase();

    return `ENQ-${year}${month}-${suffix}`;
  }

  private async validateActiveSource(sourceId: string) {
    const [source] = await this.database.db
      .select()
      .from(enquirySources)
      .where(eq(enquirySources.id, sourceId))
      .limit(1);

    if (!source || !source.isActive) {
      throw new BadRequestException(
        'Selected enquiry source does not exist or is inactive',
      );
    }

    return source;
  }

  private async validateLocation(
    stateId?: string | null,
    districtId?: string | null,
  ) {
    if (districtId) {
      const [district] = await this.database.db
        .select()
        .from(districts)
        .where(eq(districts.id, districtId))
        .limit(1);

      if (!district || !district.isActive) {
        throw new BadRequestException(
          'Selected district does not exist or is inactive',
        );
      }

      if (stateId && district.stateId !== stateId) {
        throw new BadRequestException(
          'Selected district does not belong to the selected state',
        );
      }

      if (!stateId) {
        const [state] = await this.database.db
          .select()
          .from(states)
          .where(eq(states.id, district.stateId))
          .limit(1);

        if (!state || !state.isActive) {
          throw new BadRequestException(
            'The district belongs to an inactive or unavailable state',
          );
        }
      }

      return;
    }

    if (stateId) {
      const [state] = await this.database.db
        .select()
        .from(states)
        .where(eq(states.id, stateId))
        .limit(1);

      if (!state || !state.isActive) {
        throw new BadRequestException(
          'Selected state does not exist or is inactive',
        );
      }
    }
  }

  private validateCustomFields(
  customFields?: Record<string, unknown>,
) {
  if (customFields === undefined) {
    return;
  }

  const serialized = JSON.stringify(customFields);

  if (serialized.length > 20_000) {
    throw new BadRequestException(
      'Custom fields cannot exceed 20 KB',
    );
  }

  const validateDepth = (value: unknown, depth = 0): void => {
    if (depth > 5) {
      throw new BadRequestException(
        'Custom fields nesting depth cannot exceed 5 levels',
      );
    }

    if (Array.isArray(value)) {
      value.forEach((item) => validateDepth(item, depth + 1));
      return;
    }

    if (value !== null && typeof value === 'object') {
      Object.values(value as Record<string, unknown>).forEach(
        (item) => validateDepth(item, depth + 1),
      );
    }
  };

  validateDepth(customFields);
}

  async create(dto: CreateEnquiryDto) {
    await this.validateActiveSource(dto.enquirySourceId);

    await this.validateLocation(dto.stateId, dto.districtId);

    this.validateCustomFields(dto.customFields);

    return this.enquiriesRepository.create({
      ...dto,
      enquiryNumber: this.generateEnquiryNumber(),
      status: 'PENDING',
      sourceProvider: null,
      integrationId: null,
      externalLeadId: null,
    });
  }

  async findAll(query: EnquiryQueryDto) {
    return this.enquiriesRepository.findAll({
      ...query,
      page: query.page ?? 1,
      limit: query.limit ?? 10,
    });
  }

  async findById(id: string) {
    const enquiry = await this.enquiriesRepository.findById(id);

    if (!enquiry) {
      throw new NotFoundException('Enquiry not found');
    }

    return enquiry;
  }

 async update(id: string, dto: UpdateEnquiryDto) {
  const existing = await this.findById(id);

  let stateId =
    dto.stateId !== undefined
      ? dto.stateId
      : existing.stateId;

  let districtId =
    dto.districtId !== undefined
      ? dto.districtId
      : existing.districtId;

  // If the state changes, clear the old district
  // unless a new district was explicitly provided.
  if (
    dto.stateId !== undefined &&
    dto.stateId !== existing.stateId &&
    dto.districtId === undefined
  ) {
    districtId = null;
  }

  await this.validateLocation(stateId, districtId);

  if (dto.enquirySourceId) {
    await this.validateActiveSource(dto.enquirySourceId);
  }

  this.validateCustomFields(dto.customFields);

  const updated = await this.enquiriesRepository.update(id, {
    ...dto,
    ...(districtId !== existing.districtId
      ? { districtId }
      : {}),
  });

  if (!updated) {
    throw new NotFoundException('Enquiry not found');
  }

  return updated;
}

  async updateStatus(
    id: string,
    dto: UpdateEnquiryStatusDto,
  ) {
    await this.findById(id);

    const updated = await this.enquiriesRepository.update(id, {
      status: dto.status,
    });

    if (!updated) {
      throw new NotFoundException('Enquiry not found');
    }

    return updated;
  }
}
