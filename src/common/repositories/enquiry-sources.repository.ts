
import { Injectable } from "@nestjs/common";
import {
  and,
  count,
  desc,
  eq,
  ilike,
  ne,
  sql,
} from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";
import { enquirySources } from "../../database/schema";


import { GetEnquirySourcesDto, CreateEnquirySourceDto, UpdateEnquirySourceDto } from "../../database/schema/enquiry-source.dto";

@Injectable()
export class EnquirySourcesRepository {
  constructor(private readonly database: DatabaseService) {}

  async findAll(query: GetEnquirySourcesDto) {
    const {
      search,
      isActive,
      page = 1,
      limit = 10,
    } = query;

    const conditions = [];

    if (search) {
      conditions.push(ilike(enquirySources.name, `%${search}%`));
    }

    if (typeof isActive === "boolean") {
      conditions.push(eq(enquirySources.isActive, isActive));
    }

    const whereCondition = conditions.length
      ? and(...conditions)
      : undefined;

    const offset = (page - 1) * limit;

    const [data, totalResult] = await Promise.all([
      this.database.db
        .select()
        .from(enquirySources)
        .where(whereCondition)
        .orderBy(desc(enquirySources.createdAt))
        .limit(limit)
        .offset(offset),

      this.database.db
        .select({ total: count() })
        .from(enquirySources)
        .where(whereCondition),
    ]);

    const total = Number(totalResult[0]?.total ?? 0);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string) {
    const [source] = await this.database.db
      .select()
      .from(enquirySources)
      .where(eq(enquirySources.id, id))
      .limit(1);

    return source ?? null;
  }

  async findByName(name: string, excludeId?: string) {
    const conditions = [
      sql`lower(${enquirySources.name}) = lower(${name})`,
    ];

    if (excludeId) {
      conditions.push(ne(enquirySources.id, excludeId));
    }

    const [source] = await this.database.db
      .select()
      .from(enquirySources)
      .where(and(...conditions))
      .limit(1);

    return source ?? null;
  }

  async create(payload: CreateEnquirySourceDto) {
    const [source] = await this.database.db
      .insert(enquirySources)
      .values(payload)
      .returning();

    return source;
  }

  async update(
    id: string,
    payload: UpdateEnquirySourceDto,
  ) {
    const [source] = await this.database.db
      .update(enquirySources)
      .set({
        ...payload,
        updatedAt: new Date(),
      })
      .where(eq(enquirySources.id, id))
      .returning();

    return source ?? null;
  }

  async updateStatus(id: string, isActive: boolean) {
    const [source] = await this.database.db
      .update(enquirySources)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(enquirySources.id, id))
      .returning();

    return source ?? null;
  }

  async delete(id: string) {
    const [source] = await this.database.db
      .delete(enquirySources)
      .where(eq(enquirySources.id, id))
      .returning({
        id: enquirySources.id,
        name: enquirySources.name,
      });

    return source ?? null;
  }
}
