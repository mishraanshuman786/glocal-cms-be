
import { Injectable } from "@nestjs/common";
import { and, asc, count, eq, ilike, sql } from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";

import { quotationTermsTemplates } from "../../database/schema";

import type {
  CreateQuotationTermsTemplateDto,
  UpdateQuotationTermsTemplateDto,
  QuotationTermsStatus,
} from "../dto/quotation-terms.dto";

@Injectable()
export class QuotationTermsRepository {
  constructor(private readonly database: DatabaseService) {}

  private get db() {
    return this.database.db;
  }

  async create(payload: CreateQuotationTermsTemplateDto) {
    const [template] = await this.db
      .insert(quotationTermsTemplates)
      .values({
        name: payload.name,
        description: payload.description ?? null,
        content: payload.content,
      })
      .returning();

    return template;
  }

  async findById(id: string) {
    const [template] = await this.db
      .select()
      .from(quotationTermsTemplates)
      .where(eq(quotationTermsTemplates.id, id))
      .limit(1);

    return template ?? null;
  }

  async findByName(name: string) {
    const [template] = await this.db
      .select()
      .from(quotationTermsTemplates)
      .where(
        sql`lower(${quotationTermsTemplates.name}) = lower(${name})`,
      )
      .limit(1);

    return template ?? null;
  }

  async findAll(query: {
    search?: string;
    status?: QuotationTermsStatus;
    page: number;
    limit: number;
  }) {
    const offset = (query.page - 1) * query.limit;
    const conditions = [];

    if (query.search?.trim()) {
      conditions.push(
        ilike(
          quotationTermsTemplates.name,
          `%${query.search.trim()}%`,
        ),
      );
    }

    if (query.status) {
      conditions.push(
        eq(quotationTermsTemplates.status, query.status),
      );
    }

    const whereCondition = conditions.length
      ? and(...conditions)
      : undefined;

    const data = await this.db
      .select()
      .from(quotationTermsTemplates)
      .where(whereCondition)
      .orderBy(asc(quotationTermsTemplates.name))
      .limit(query.limit)
      .offset(offset);

    const [totalResult] = await this.db
      .select({ total: count() })
      .from(quotationTermsTemplates)
      .where(whereCondition);

    const total = Number(totalResult.total);

    return {
      data,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findDetails(id: string) {
    return this.findById(id);
  }

  async update(
    id: string,
    payload: UpdateQuotationTermsTemplateDto,
  ) {
    const [updated] = await this.db
      .update(quotationTermsTemplates)
      .set({
        ...(payload.name !== undefined && {
          name: payload.name,
        }),
        ...(payload.description !== undefined && {
          description: payload.description,
        }),
        ...(payload.content !== undefined && {
          content: payload.content,
        }),
        updatedAt: new Date(),
      })
      .where(eq(quotationTermsTemplates.id, id))
      .returning();

    return updated ?? null;
  }

  async setDefault(id: string) {
    return this.db.transaction(async (tx) => {
      await tx
        .update(quotationTermsTemplates)
        .set({
          isDefault: false,
          updatedAt: new Date(),
        })
        .where(eq(quotationTermsTemplates.isDefault, true));

      const [updated] = await tx
        .update(quotationTermsTemplates)
        .set({
          isDefault: true,
          updatedAt: new Date(),
        })
        .where(eq(quotationTermsTemplates.id, id))
        .returning();

      return updated ?? null;
    });
  }

  async updateStatus(id: string, status: QuotationTermsStatus) {
    const [updated] = await this.db
      .update(quotationTermsTemplates)
      .set({
        status,
        ...(status === "INACTIVE" && {
          isDefault: false,
        }),
        updatedAt: new Date(),
      })
      .where(eq(quotationTermsTemplates.id, id))
      .returning();

    return updated ?? null;
  }

  async delete(id: string) {
    const [deleted] = await this.db
      .delete(quotationTermsTemplates)
      .where(eq(quotationTermsTemplates.id, id))
      .returning();

    return deleted ?? null;
  }
}
