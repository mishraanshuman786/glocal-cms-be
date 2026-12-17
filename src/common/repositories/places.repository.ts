
import { Injectable } from "@nestjs/common";
import { and, eq, asc, count, ilike, sql } from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";
import { countries, places } from "../../database/schema";

import type {
  CreatePlaceDto,
  ListPlacesDto,
  UpdatePlaceDto,
  BulkPlaceItemDto,
} from "../dto/places.dto";

@Injectable()
export class PlacesRepository {
  constructor(private readonly database: DatabaseService) {}

  private get db() {
    return this.database.db;
  }

  async create(payload: CreatePlaceDto) {
    const [place] = await this.db
      .insert(places)
      .values({
        countryId: payload.countryId,
        name: payload.name,
        type: payload.type ?? "CITY",
        isActive: payload.isActive ?? true,
      })
      .returning();

    return place;
  }

  async createMany(
    countryId: string,
    items: BulkPlaceItemDto[],
  ) {
    return this.db.transaction(async (tx) => {
      return tx
        .insert(places)
        .values(
          items.map((item) => ({
            name: item.name.trim(),
            countryId,
            type: item.type ?? "CITY",
            isActive: item.isActive ?? true,
          })),
        )
        .returning();
    });
  }

  async findByName(name: string, countryId: string) {
    const [place] = await this.db
      .select()
      .from(places)
      .where(
        and(
          eq(places.countryId, countryId),
          ilike(places.name, name),
        ),
      )
      .limit(1);

    return place ?? null;
  }

  async findById(id: string) {
    const [place] = await this.db
      .select()
      .from(places)
      .where(eq(places.id, id))
      .limit(1);

    return place ?? null;
  }

  async findAll(query: ListPlacesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (query.search?.trim()) {
      conditions.push(
        ilike(places.name, `%${query.search.trim()}%`),
      );
    }

    if (query.countryId) {
      conditions.push(eq(places.countryId, query.countryId));
    }

    if (query.type) {
      conditions.push(eq(places.type, query.type));
    }

    if (query.isActive !== undefined) {
      conditions.push(eq(places.isActive, query.isActive));
    }

    const whereCondition = conditions.length
      ? and(...conditions)
      : undefined;

    const data = await this.db
      .select({
        id: places.id,
        name: places.name,
        countryId: places.countryId,
        type: places.type,
        isActive: places.isActive,
        createdAt: places.createdAt,
        updatedAt: places.updatedAt,
        country: {
          id: countries.id,
          name: countries.name,
          countryCode: countries.countryCode,
        },
      })
      .from(places)
      .innerJoin(countries, eq(places.countryId, countries.id))
      .where(whereCondition)
      .orderBy(asc(places.name))
      .limit(limit)
      .offset(offset);

    const [totalResult] = await this.db
      .select({ total: count() })
      .from(places)
      .where(whereCondition);

    const total = Number(totalResult.total);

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

  async update(id: string, payload: UpdatePlaceDto) {
    const [updatedPlace] = await this.db
      .update(places)
      .set({
        ...(payload.name !== undefined && {
          name: payload.name,
        }),
        ...(payload.countryId !== undefined && {
          countryId: payload.countryId,
        }),
        ...(payload.type !== undefined && {
          type: payload.type,
        }),
        ...(payload.isActive !== undefined && {
          isActive: payload.isActive,
        }),
        updatedAt: new Date(),
      })
      .where(eq(places.id, id))
      .returning();

    return updatedPlace ?? null;
  }

  async updateStatus(id: string, isActive: boolean) {
    const [updatedPlace] = await this.db
      .update(places)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(places.id, id))
      .returning();

    return updatedPlace ?? null;
  }

  async delete(id: string) {
    const deletedRows = await this.db
      .delete(places)
      .where(eq(places.id, id))
      .returning({
        id: places.id,
        name: places.name,
      });

    return deletedRows[0] ?? null;
  }

 async getSummary() {
  const [stats] = await this.db
    .select({
      totalPlaces: count(),
      inactivePlaces: sql<number>`
        count(*) filter (where ${places.isActive} = false)::int
      `,
    })
    .from(places);

  return {
    totalPlaces: Number(stats.totalPlaces),
    inactivePlaces: Number(stats.inactivePlaces),
  };
}
}
