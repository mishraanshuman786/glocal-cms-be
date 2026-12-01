
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { EnquirySourcesRepository } from "../../common/repositories/enquiry-sources.repository";



import { CreateEnquirySourceDto, GetEnquirySourcesDto, UpdateEnquirySourceDto, UpdateEnquirySourceStatusDto } from "../../database/schema/enquiry-source.dto";
@Injectable()
export class EnquirySourcesService {
  constructor(
    private readonly enquirySourcesRepository: EnquirySourcesRepository,
  ) {}

  async findAll(query: GetEnquirySourcesDto) {
    return this.enquirySourcesRepository.findAll(query);
  }

  async findById(id: string) {
    const source = await this.enquirySourcesRepository.findById(id);

    if (!source) {
      throw new NotFoundException("Enquiry source not found.");
    }

    return source;
  }

  async create(payload: CreateEnquirySourceDto) {
    const existingSource =
      await this.enquirySourcesRepository.findByName(payload.name);

    if (existingSource) {
      throw new ConflictException(
        "An enquiry source with this name already exists.",
      );
    }

    try {
      return await this.enquirySourcesRepository.create(payload);
    } catch (error) {
      this.handleDuplicateError(error);
    }
  }

  async update(
    id: string,
    payload: UpdateEnquirySourceDto,
  ) {
    await this.findById(id);

    if (payload.name) {
      const existingSource =
        await this.enquirySourcesRepository.findByName(
          payload.name,
          id,
        );

      if (existingSource) {
        throw new ConflictException(
          "An enquiry source with this name already exists.",
        );
      }
    }

    try {
      const updatedSource =
        await this.enquirySourcesRepository.update(id, payload);

      if (!updatedSource) {
        throw new NotFoundException("Enquiry source not found.");
      }

      return updatedSource;
    } catch (error) {
      this.handleDuplicateError(error);
    }
  }

  async updateStatus(
    id: string,
    payload: UpdateEnquirySourceStatusDto,
  ) {
    await this.findById(id);

    const updatedSource =
      await this.enquirySourcesRepository.updateStatus(
        id,
        payload.isActive,
      );

    if (!updatedSource) {
      throw new NotFoundException("Enquiry source not found.");
    }

    return updatedSource;
  }

  async delete(id: string) {
    await this.findById(id);

    const deletedSource =
      await this.enquirySourcesRepository.delete(id);

    if (!deletedSource) {
      throw new NotFoundException("Enquiry source not found.");
    }

    return deletedSource;
  }

  private handleDuplicateError(error: unknown): never {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new ConflictException(
        "An enquiry source with this name already exists.",
      );
    }

    throw error;
  }
}
