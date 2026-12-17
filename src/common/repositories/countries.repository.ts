
import { Injectable } from "@nestjs/common";
import { and, eq, asc, count, ilike, sql } from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";
import { countries, places } from "../../database/schema";

import type {
  CreateCountryDto,
  ListCountriesDto,
  UpdateCountryDto,
} from "../dto/countries.dto";

@Injectable()
export class CountriesRepository {
  constructor(private readonly database: DatabaseService) {}

  private get db() {
    return this.database.db;
  }

  async create(payload: CreateCountryDto) {
    const [country] = await this.db
      .insert(countries)
      .values({
        name: payload.name,
        countryCode: payload.countryCode,
        iso3Code: payload.iso3Code,
        phoneCode: payload.phoneCode,
      })
      .returning();

    return country;
  }

  async findByName(name: string) {
    const [country] = await this.db
      .select()
      .from(countries)
      .where(ilike(countries.name, name))
      .limit(1);

    return country ?? null;
  }

  async findByCode(countryCode: string) {
    const [country] = await this.db
      .select()
      .from(countries)
      .where(eq(countries.countryCode, countryCode.toUpperCase()))
      .limit(1);

    return country ?? null;
  }

  async findById(id: string) {
    const [country] = await this.db
      .select()
      .from(countries)
      .where(eq(countries.id, id))
      .limit(1);

    return country ?? null;
  }

  async findAll(query: ListCountriesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (query.search?.trim()) {
      conditions.push(
        ilike(countries.name, `%${query.search.trim()}%`),
      );
    }

    if (query.isActive !== undefined && query.isActive !== null) {
      conditions.push(eq(countries.isActive, query.isActive));
    }

    const whereCondition = conditions.length
      ? and(...conditions)
      : undefined;

    const data = await this.db
      .select({
        id: countries.id,
        name: countries.name,
        countryCode: countries.countryCode,
        iso3Code: countries.iso3Code,
        phoneCode: countries.phoneCode,
        isActive: countries.isActive,
        createdAt: countries.createdAt,
        updatedAt: countries.updatedAt,
        placeCount: sql<number>`count(${places.id})::int`,
      })
      .from(countries)
      .leftJoin(places, eq(places.countryId, countries.id))
      .where(whereCondition)
      .groupBy(countries.id)
      .orderBy(asc(countries.name))
      .limit(limit)
      .offset(offset);

    const [totalResult] = await this.db
      .select({ total: count() })
      .from(countries)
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

  async update(id: string, payload: UpdateCountryDto) {
    const [updatedCountry] = await this.db
      .update(countries)
      .set({
        ...(payload.name !== undefined && { name: payload.name }),
        ...(payload.countryCode !== undefined && {
          countryCode: payload.countryCode,
        }),
        ...(payload.iso3Code !== undefined && {
          iso3Code: payload.iso3Code,
        }),
        ...(payload.phoneCode !== undefined && {
          phoneCode: payload.phoneCode,
        }),
        updatedAt: new Date(),
      })
      .where(eq(countries.id, id))
      .returning();

    return updatedCountry ?? null;
  }

  async updateStatus(id: string, isActive: boolean) {
    const [updatedCountry] = await this.db
      .update(countries)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(countries.id, id))
      .returning();

    return updatedCountry ?? null;
  }

  async getSummary() {
    const [countryStats] = await this.db
      .select({
        totalCountries: count(),
        inactiveCountries: sql<number>`
          count(*) filter (where ${countries.isActive} = false)::int
        `,
      })
      .from(countries);

    const [placeStats] = await this.db
      .select({
        totalPlaces: count(),
      })
      .from(places);

    return {
      totalCountries: Number(countryStats.totalCountries),
      inactiveCountries: Number(countryStats.inactiveCountries),
      totalPlaces: Number(placeStats.totalPlaces),
    };
  }
}
