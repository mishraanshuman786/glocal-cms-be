import { Injectable } from "@nestjs/common";
import {
  and,
  count,
  desc,
  eq,
  ilike,
  or,
} from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";

import {
  enquiries,
  enquirySources,
  enquiryTypes,
  enquiryCategories,
  states,
  districts,
} from "../../database/schema";

@Injectable()
export class EnquiriesRepository {
  constructor(private readonly database: DatabaseService) {}

  async create(data: typeof enquiries.$inferInsert) {
    const [result] = await this.database.db
      .insert(enquiries)
      .values(data)
      .returning();

    return result;
  }

  async createImported(data: typeof enquiries.$inferInsert) {
    const [result] = await this.database.db
      .insert(enquiries)
      .values(data)
      .onConflictDoNothing({
        target: [
          enquiries.integrationId,
          enquiries.externalLeadId,
        ],
      })
      .returning();

    return result ?? null;
  }


async findById(id: string) {
  const [result] = await this.database.db
    .select({
      id: enquiries.id,
      enquiryNumber: enquiries.enquiryNumber,
      clientName: enquiries.clientName,
      companyName: enquiries.companyName,
      mobile: enquiries.mobile,
      alternateMobile: enquiries.alternateMobile,
      email: enquiries.email,

      stateId: enquiries.stateId,
      stateName: states.name,

      districtId: enquiries.districtId,
      districtName: districts.name,

      city: enquiries.city,
      pincode: enquiries.pincode,
      address: enquiries.address,

      enquiryTypeId: enquiries.enquiryTypeId,
      enquiryTypeName: enquiryTypes.name,
      enquiryTypeColor: enquiryTypes.color,

      enquiryCategoryId: enquiries.enquiryCategoryId,
      enquiryCategoryName: enquiryCategories.name,
      enquiryCategoryColor: enquiryCategories.color,

      enquirySourceId: enquiries.enquirySourceId,
      enquirySourceName: enquirySources.name,
      enquirySourceColor: enquirySources.color,

      sourceProvider: enquiries.sourceProvider,
      integrationId: enquiries.integrationId,

      externalLeadId: enquiries.externalLeadId,
      externalFormId: enquiries.externalFormId,
      externalCampaignId: enquiries.externalCampaignId,
      externalAdId: enquiries.externalAdId,

      customFields: enquiries.customFields,
      status: enquiries.status,
      capturedAt: enquiries.capturedAt,
      createdAt: enquiries.createdAt,
      updatedAt: enquiries.updatedAt,
    })
    .from(enquiries)
    .leftJoin(
      enquirySources,
      eq(enquiries.enquirySourceId, enquirySources.id),
    )
    .leftJoin(
      enquiryTypes,
      eq(enquiries.enquiryTypeId, enquiryTypes.id),
    )
    .leftJoin(
      enquiryCategories,
      eq(enquiries.enquiryCategoryId, enquiryCategories.id),
    )
    .leftJoin(
      states,
      eq(enquiries.stateId, states.id),
    )
    .leftJoin(
      districts,
      eq(enquiries.districtId, districts.id),
    )
    .where(eq(enquiries.id, id))
    .limit(1);

  return result ?? null;
}


  async findByExternalLeadId(
    integrationId: string,
    externalLeadId: string,
  ) {
    const [result] = await this.database.db
      .select()
      .from(enquiries)
      .where(
        and(
          eq(enquiries.integrationId, integrationId),
          eq(enquiries.externalLeadId, externalLeadId),
        ),
      )
      .limit(1);

    return result ?? null;
  }

  async update(
    id: string,
    data: Partial<typeof enquiries.$inferInsert>,
  ) {
    const [result] = await this.database.db
      .update(enquiries)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(enquiries.id, id))
      .returning();

    return result ?? null;
  }

  async updateByExternalLeadId(
    integrationId: string,
    externalLeadId: string,
    data: Partial<typeof enquiries.$inferInsert>,
  ) {
    const [result] = await this.database.db
      .update(enquiries)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(enquiries.integrationId, integrationId),
          eq(enquiries.externalLeadId, externalLeadId),
        ),
      )
      .returning();

    return result ?? null;
  }

  async findAll(filters: {
    search?: string;
    status?: string;
    enquirySourceId?: string;
    enquiryTypeId?: string;
    enquiryCategoryId?: string;
    stateId?: string;
    districtId?: string;
    page: number;
    limit: number;
  }) {
    const conditions = [];

    if (filters.status) {
      conditions.push(
        eq(enquiries.status, filters.status as typeof enquiries.$inferSelect.status),
      );
    }

    if (filters.enquirySourceId) {
      conditions.push(
        eq(enquiries.enquirySourceId, filters.enquirySourceId),
      );
    }

    if (filters.enquiryTypeId) {
      conditions.push(
        eq(enquiries.enquiryTypeId, filters.enquiryTypeId),
      );
    }

    if (filters.enquiryCategoryId) {
      conditions.push(
        eq(enquiries.enquiryCategoryId, filters.enquiryCategoryId),
      );
    }

    if (filters.stateId) {
      conditions.push(eq(enquiries.stateId, filters.stateId));
    }

    if (filters.districtId) {
      conditions.push(eq(enquiries.districtId, filters.districtId));
    }

    if (filters.search?.trim()) {
      const search = `%${filters.search.trim()}%`;

      conditions.push(
        or(
          ilike(enquiries.enquiryNumber, search),
          ilike(enquiries.clientName, search),
          ilike(enquiries.companyName, search),
          ilike(enquiries.mobile, search),
          ilike(enquiries.email, search),
        )!,
      );
    }

    const whereCondition = conditions.length
      ? and(...conditions)
      : undefined;

    const offset = (filters.page - 1) * filters.limit;

    const [items, totalResult] = await Promise.all([
      this.database.db
        .select({
          id: enquiries.id,
          enquiryNumber: enquiries.enquiryNumber,
          clientName: enquiries.clientName,
          companyName: enquiries.companyName,
          mobile: enquiries.mobile,
          alternateMobile: enquiries.alternateMobile,
          email: enquiries.email,

          stateId: enquiries.stateId,
          stateName: states.name,

          districtId: enquiries.districtId,
          districtName: districts.name,

          city: enquiries.city,
          pincode: enquiries.pincode,
          address: enquiries.address,

          enquiryTypeId: enquiries.enquiryTypeId,
          enquiryTypeName: enquiryTypes.name,
          enquiryTypeColor: enquiryTypes.color,

          enquiryCategoryId: enquiries.enquiryCategoryId,
          enquiryCategoryName: enquiryCategories.name,
          enquiryCategoryColor: enquiryCategories.color,

          enquirySourceId: enquiries.enquirySourceId,
          enquirySourceName: enquirySources.name,
          enquirySourceColor: enquirySources.color,

          sourceProvider: enquiries.sourceProvider,
          integrationId: enquiries.integrationId,

          status: enquiries.status,
          capturedAt: enquiries.capturedAt,
          createdAt: enquiries.createdAt,
          updatedAt: enquiries.updatedAt,
        })
        .from(enquiries)
        .leftJoin(
          enquirySources,
          eq(enquiries.enquirySourceId, enquirySources.id),
        )
        .leftJoin(
          enquiryTypes,
          eq(enquiries.enquiryTypeId, enquiryTypes.id),
        )
        .leftJoin(
          enquiryCategories,
          eq(enquiries.enquiryCategoryId, enquiryCategories.id),
        )
        .leftJoin(
          states,
          eq(enquiries.stateId, states.id),
        )
        .leftJoin(
          districts,
          eq(enquiries.districtId, districts.id),
        )
        .where(whereCondition)
        .orderBy(desc(enquiries.createdAt))
        .limit(filters.limit)
        .offset(offset),

      this.database.db
        .select({
          total: count(),
        })
        .from(enquiries)
        .where(whereCondition),
    ]);

    const total = Number(totalResult[0]?.total ?? 0);

    return {
      data: items,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit),
      },
    };
  }
}