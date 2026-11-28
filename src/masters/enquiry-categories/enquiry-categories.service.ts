
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { EnquiryCategoriesRepository } from "../../common/repositories/enquiry-categories.repository";

import type { CreateEnquiryCategoryDto, UpdateEnquiryCategoryDto, UpdateEnquiryCategoryStatusDto, GetEnquiryCategoriesDto } from "../../common/dto/enquiry-category.dto";


@Injectable()
export class EnquiryCategoriesService {
  constructor(
    private readonly enquiryCategoriesRepository: EnquiryCategoriesRepository,
  ) {}

  private handleDatabaseError(error: unknown): never {
    const dbError = error as {
      code?: string;
      constraint?: string;
    };

    if (
      dbError?.code === "23505" ||
      dbError?.constraint === "enquiry_categories_name_unique"
    ) {
      throw new ConflictException(
        "An enquiry category with this name already exists",
      );
    }

    throw error;
  }

  async findAll(query: GetEnquiryCategoriesDto) {
    return this.enquiryCategoriesRepository.findAll(query);
  }

  async findById(id: string) {
    const category =
      await this.enquiryCategoriesRepository.findById(id);

    if (!category) {
      throw new NotFoundException("Enquiry category not found");
    }

    return category;
  }

  async create(payload: CreateEnquiryCategoryDto) {
    const existingCategory =
      await this.enquiryCategoriesRepository.findByName(
        payload.name,
      );

    if (existingCategory) {
      throw new ConflictException(
        "An enquiry category with this name already exists",
      );
    }

    try {
      return await this.enquiryCategoriesRepository.create(payload);
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async update(
    id: string,
    payload: UpdateEnquiryCategoryDto,
  ) {
    await this.findById(id);

    if (payload.name) {
      const existingCategory =
        await this.enquiryCategoriesRepository.findByName(
          payload.name,
          id,
        );

      if (existingCategory) {
        throw new ConflictException(
          "An enquiry category with this name already exists",
        );
      }
    }

    try {
      const updatedCategory =
        await this.enquiryCategoriesRepository.update(id, payload);

      if (!updatedCategory) {
        throw new NotFoundException("Enquiry category not found");
      }

      return updatedCategory;
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async updateStatus(
    id: string,
    payload: UpdateEnquiryCategoryStatusDto,
  ) {
    await this.findById(id);

    const updatedCategory =
      await this.enquiryCategoriesRepository.updateStatus(
        id,
        payload.isActive,
      );

    if (!updatedCategory) {
      throw new NotFoundException("Enquiry category not found");
    }

    return updatedCategory;
  }

  async delete(id: string) {
    await this.findById(id);

    const deletedCategory =
      await this.enquiryCategoriesRepository.delete(id);

    if (!deletedCategory) {
      throw new NotFoundException("Enquiry category not found");
    }

    return deletedCategory;
  }
}
