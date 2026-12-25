
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { eq } from "drizzle-orm";

import { DatabaseService } from "../../../database/database.service";
import { enquirySources } from "../../../database/schema";

import { LeadIntegrationsRepository } from "../../../common/repositories/lead-integrations.repository";

import {
  CreateLeadIntegrationDto,
  UpdateLeadIntegrationDto,
} from "../../../common/dto/lead-integrations.dto";

@Injectable()
export class LeadIntegrationsService {
  constructor(
    private readonly repository: LeadIntegrationsRepository,
    private readonly database: DatabaseService,
  ) {}

  private async validateSource(sourceId: string) {
    const [source] = await this.database.db
      .select()
      .from(enquirySources)
      .where(eq(enquirySources.id, sourceId))
      .limit(1);

    if (!source || !source.isActive) {
      throw new BadRequestException(
        "Selected enquiry source does not exist or is inactive",
      );
    }

    return source;
  }

  private sanitize(integration: any) {
    if (!integration) return integration;

    const {
      encryptedCredentials,
      ...safeIntegration
    } = integration;

    return safeIntegration;
  }

  async create(dto: CreateLeadIntegrationDto) {
    // Facebook connections must go through OAuth.
    if (dto.provider === "FACEBOOK") {
      throw new BadRequestException(
        "Facebook integrations must be connected using Facebook OAuth",
      );
    }

    await this.validateSource(dto.enquirySourceId);

    const existing = dto.externalAccountId
      ? await this.repository.findByProviderAndExternalAccountId(
          dto.provider,
          dto.externalAccountId,
        )
      : null;

    if (existing) {
      throw new BadRequestException(
        "An integration already exists for this provider account",
      );
    }

    const integration = await this.repository.create({
      provider: dto.provider,
      name: dto.name,
      externalAccountId: dto.externalAccountId ?? null,
      externalAccountName: dto.externalAccountName ?? null,
      enquirySourceId: dto.enquirySourceId,
      settings: dto.settings ?? {},
      status: "PENDING",
    });

    return this.sanitize(integration);
  }

  async findAll() {
    const integrations = await this.repository.findAll();

    return integrations.map((integration) =>
      this.sanitize(integration),
    );
  }

  async findById(id: string) {
    const integration = await this.repository.findById(id);

    if (!integration) {
      throw new NotFoundException("Integration not found");
    }

    return this.sanitize(integration);
  }

  async update(id: string, dto: UpdateLeadIntegrationDto) {
    const existing = await this.repository.findById(id);

    if (!existing) {
      throw new NotFoundException("Integration not found");
    }

    // Facebook Page IDs and providers are managed by OAuth.
    if (existing.provider === "FACEBOOK") {
      if (dto.externalAccountId !== undefined) {
        throw new BadRequestException(
          "Facebook Page ID cannot be changed manually",
        );
      }
    }

    if (dto.enquirySourceId) {
      await this.validateSource(dto.enquirySourceId);
    }

    const updated = await this.repository.update(id, {
      ...dto,
      settings: dto.settings ?? existing.settings,
    });

    return this.sanitize(updated);
  }

  async updateStatus(
    id: string,
    status: "ACTIVE" | "INACTIVE",
  ) {
    const existing = await this.repository.findById(id);

    if (!existing) {
      throw new NotFoundException("Integration not found");
    }

    if (status === "ACTIVE") {
      await this.validateSource(existing.enquirySourceId);

      if (existing.provider === "FACEBOOK") {
        if (!existing.externalAccountId) {
          throw new BadRequestException(
            "Facebook Page ID is missing",
          );
        }

        if (!existing.encryptedCredentials) {
          throw new BadRequestException(
            "Facebook Page credentials are missing. Reconnect using Facebook OAuth.",
          );
        }
      }
    }

    const updated = await this.repository.updateStatus(
      id,
      status,
      null,
    );

    return this.sanitize(updated);
  }
}
