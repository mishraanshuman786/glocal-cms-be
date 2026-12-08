import { Injectable } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";
import {
  leadIntegrations,
  enquirySources,
} from "../../database/schema";

@Injectable()
export class LeadIntegrationsRepository {
  constructor(private readonly database: DatabaseService) {}

    async create(data: typeof leadIntegrations.$inferInsert) {
    const [integration] = await this.database.db
      .insert(leadIntegrations)
      .values(data)
      .returning();

    return integration;
  }

  async findById(id: string) {
    const [result] = await this.database.db
      .select()
      .from(leadIntegrations)
      .where(eq(leadIntegrations.id, id))
      .limit(1);

    return result ?? null;
  }

  async findByProviderAndExternalAccountId(
    provider: 'FACEBOOK' | 'GOOGLE_ADS' | 'WEBSITE',
    externalAccountId: string,
  ) {
    const [integration] = await this.database.db
      .select()
      .from(leadIntegrations)
      .where(
        and(
          eq(leadIntegrations.provider, provider),
          eq(
            leadIntegrations.externalAccountId,
            externalAccountId,
          ),
        ),
      )
      .limit(1);

    return integration ?? null;
  }

 async findActiveByProviderAndExternalAccountId(
    provider: 'FACEBOOK' | 'GOOGLE_ADS' | 'WEBSITE',
    externalAccountId: string,
  ) {
    const [integration] = await this.database.db
      .select()
      .from(leadIntegrations)
      .where(
        and(
          eq(leadIntegrations.provider, provider),
          eq(
            leadIntegrations.externalAccountId,
            externalAccountId,
          ),
          eq(leadIntegrations.status, 'ACTIVE'),
        ),
      )
      .limit(1);

    return integration ?? null;
  }


  async findAll() {
    return this.database.db
      .select({
        id: leadIntegrations.id,
        provider: leadIntegrations.provider,
        name: leadIntegrations.name,
        externalAccountId: leadIntegrations.externalAccountId,
        externalAccountName: leadIntegrations.externalAccountName,
        enquirySourceId: leadIntegrations.enquirySourceId,
        status: leadIntegrations.status,
        settings: leadIntegrations.settings,
        lastSyncedAt: leadIntegrations.lastSyncedAt,
        lastError: leadIntegrations.lastError,
        createdAt: leadIntegrations.createdAt,
        updatedAt: leadIntegrations.updatedAt,
        enquirySourceName: enquirySources.name,
      })
      .from(leadIntegrations)
      .leftJoin(
        enquirySources,
        eq(leadIntegrations.enquirySourceId, enquirySources.id),
      )
      .orderBy(desc(leadIntegrations.createdAt));
  }

   async update(
    id: string,
    data: Partial<typeof leadIntegrations.$inferInsert>,
  ) {
    const [integration] = await this.database.db
      .update(leadIntegrations)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(leadIntegrations.id, id))
      .returning();

    return integration ?? null;
  }

  async updateStatus(
    id: string,
    status: "PENDING" | "ACTIVE" | "INACTIVE" | "ERROR",
    lastError?: string | null,
  ) {
    const [result] = await this.database.db
      .update(leadIntegrations)
      .set({
        status,
        lastError: lastError ?? null,
        updatedAt: new Date(),
      })
      .where(eq(leadIntegrations.id, id))
      .returning();

    return result ?? null;
  }
}