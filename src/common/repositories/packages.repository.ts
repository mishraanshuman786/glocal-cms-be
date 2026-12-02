
import { Injectable } from "@nestjs/common";
import {
  and,
  count,
  desc,
  eq,
  ilike,
} from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";
import { packages } from "../../database/schema";

import type {
  CreatePackageDto,
  GetPackagesDto,
  UpdatePackageDto,
} from "../../common/dto/package.dto";

@Injectable()
export class PackagesRepository {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  async create(payload: CreatePackageDto) {
    const [result] = await this.database.db
      .insert(packages)
      .values({
        title: payload.title,
        priceLabel: payload.priceLabel,
        price: payload.price,
        routeDetails: payload.routeDetails,
        isActive: payload.isActive ?? true,
      })
      .returning();

    return result;
  }

  async findAll(query: GetPackagesDto) {
    const {
      search,
      isActive,
      page = 1,
      limit = 10,
    } = query;

    const conditions = [];

    if (search) {
      conditions.push(
        ilike(packages.title, `%${search}%`),
      );
    }

    if (isActive !== undefined) {
      conditions.push(
        eq(packages.isActive, isActive),
      );
    }

    const whereCondition =
      conditions.length > 0
        ? and(...conditions)
        : undefined;

    const offset = (page - 1) * limit;

    const [items, totalResult] = await Promise.all([
      this.database.db
        .select()
        .from(packages)
        .where(whereCondition)
        .orderBy(desc(packages.createdAt))
        .limit(limit)
        .offset(offset),

      this.database.db
        .select({ total: count() })
        .from(packages)
        .where(whereCondition),
    ]);

    const total = Number(totalResult[0]?.total ?? 0);

    return {
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string) {
    const [result] = await this.database.db
      .select()
      .from(packages)
      .where(eq(packages.id, id))
      .limit(1);

    return result ?? null;
  }

  async update(id: string, payload: UpdatePackageDto) {
    const [result] = await this.database.db
      .update(packages)
      .set({
        ...payload,
        updatedAt: new Date(),
      })
      .where(eq(packages.id, id))
      .returning();

    return result ?? null;
  }

  async updateStatus(id: string, isActive: boolean) {
    const [result] = await this.database.db
      .update(packages)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(packages.id, id))
      .returning();

    return result ?? null;
  }

  async delete(id: string) {
    const [result] = await this.database.db
      .delete(packages)
      .where(eq(packages.id, id))
      .returning({
        id: packages.id,
        title: packages.title,
      });

    return result ?? null;
  }
}
