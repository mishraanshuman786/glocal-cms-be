
import { Injectable } from "@nestjs/common";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  or,
} from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";
import {
  hotels,
  places,
  countries,
} from "../../database/schema";

import {
  CreateHotelDto,
  UpdateHotelDto,
  GetHotelsQueryDto,
} from "../dto/hotel.dto";

@Injectable()
export class HotelsRepository {
  constructor(private readonly database: DatabaseService) {}

  private get db() {
    return this.database.db;
  }

  async placeExists(placeId: string): Promise<boolean> {
    const [place] = await this.db
      .select({ id: places.id })
      .from(places)
      .innerJoin(countries, eq(places.countryId, countries.id))
      .where(
        and(
          eq(places.id, placeId),
          eq(places.isActive, true),
          eq(countries.isActive, true),
        ),
      )
      .limit(1);

    return !!place;
  }

  async create(payload: CreateHotelDto) {
    const [hotel] = await this.db
      .insert(hotels)
      .values({
        hotelName: payload.hotelName.trim(),
        address: payload.address.trim(),
        placeId: payload.placeId,
        pincode: payload.pincode?.trim() || null,
        isActive: payload.isActive ?? true,
        contactPerson: payload.contactPerson?.trim() || null,
        phone: payload.phone?.trim() || null,
        email: payload.email?.trim() || null,
        website: payload.website?.trim() || null,
        notes: payload.notes?.trim() || null,
      })
      .returning();

    return hotel;
  }

  async findAll(query: GetHotelsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (query.search) {
      const searchTerm = `%${query.search}%`;

      conditions.push(
        or(
          ilike(hotels.hotelName, searchTerm),
          ilike(hotels.address, searchTerm),
          ilike(hotels.pincode, searchTerm),
          ilike(hotels.contactPerson, searchTerm),
          ilike(hotels.phone, searchTerm),
          ilike(hotels.email, searchTerm),
          ilike(places.name, searchTerm),
          ilike(countries.name, searchTerm),
        ),
      );
    }

    if (query.isActive !== undefined) {
      conditions.push(eq(hotels.isActive, query.isActive));
    }

    if (query.placeId) {
  conditions.push(eq(hotels.placeId, query.placeId));
}

    const whereCondition = conditions.length
      ? and(...conditions)
      : undefined;

    const [totalResult] = await this.db
      .select({ total: count() })
      .from(hotels)
      .leftJoin(places, eq(hotels.placeId, places.id))
      .leftJoin(countries, eq(places.countryId, countries.id))
      .where(whereCondition);

    const total = Number(totalResult.total);

    const rows = await this.db
      .select({
        id: hotels.id,
        hotelName: hotels.hotelName,
        address: hotels.address,
        placeId: hotels.placeId,
        placeName: places.name,
        countryId: countries.id,
        countryName: countries.name,
        pincode: hotels.pincode,
        isActive: hotels.isActive,
        contactPerson: hotels.contactPerson,
        phone: hotels.phone,
        email: hotels.email,
        website: hotels.website,
        notes: hotels.notes,
        createdAt: hotels.createdAt,
        updatedAt: hotels.updatedAt,
      })
      .from(hotels)
      .leftJoin(places, eq(hotels.placeId, places.id))
      .leftJoin(countries, eq(places.countryId, countries.id))
      .where(whereCondition)
      .orderBy(desc(hotels.createdAt), asc(hotels.hotelName))
      .limit(limit)
      .offset(offset);

    return {
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string) {
    const [hotel] = await this.db
      .select({
        id: hotels.id,
        hotelName: hotels.hotelName,
        address: hotels.address,
        placeId: hotels.placeId,
        placeName: places.name,
        countryId: countries.id,
        countryName: countries.name,
        pincode: hotels.pincode,
        isActive: hotels.isActive,
        contactPerson: hotels.contactPerson,
        phone: hotels.phone,
        email: hotels.email,
        website: hotels.website,
        notes: hotels.notes,
        createdAt: hotels.createdAt,
        updatedAt: hotels.updatedAt,
      })
      .from(hotels)
      .leftJoin(places, eq(hotels.placeId, places.id))
      .leftJoin(countries, eq(places.countryId, countries.id))
      .where(eq(hotels.id, id))
      .limit(1);

    return hotel ?? null;
  }

  async update(id: string, payload: UpdateHotelDto) {
    const updateData: Partial<typeof hotels.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (payload.hotelName !== undefined) {
      updateData.hotelName = payload.hotelName.trim();
    }

    if (payload.address !== undefined) {
      updateData.address = payload.address.trim();
    }

    if (payload.placeId !== undefined) {
      updateData.placeId = payload.placeId;
    }

    if (payload.pincode !== undefined) {
      updateData.pincode = payload.pincode.trim() || null;
    }

    if (payload.isActive !== undefined) {
      updateData.isActive = payload.isActive;
    }

    if (payload.contactPerson !== undefined) {
      updateData.contactPerson = payload.contactPerson.trim() || null;
    }

    if (payload.phone !== undefined) {
      updateData.phone = payload.phone.trim() || null;
    }

    if (payload.email !== undefined) {
      updateData.email = payload.email.trim() || null;
    }

    if (payload.website !== undefined) {
      updateData.website = payload.website.trim() || null;
    }

    if (payload.notes !== undefined) {
      updateData.notes = payload.notes.trim() || null;
    }

    const [hotel] = await this.db
      .update(hotels)
      .set(updateData)
      .where(eq(hotels.id, id))
      .returning();

    return hotel ?? null;
  }

  async updateStatus(id: string, isActive: boolean) {
    const [hotel] = await this.db
      .update(hotels)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(hotels.id, id))
      .returning();

    return hotel ?? null;
  }

  async delete(id: string) {
    const [hotel] = await this.db
      .delete(hotels)
      .where(eq(hotels.id, id))
      .returning({
        id: hotels.id,
        hotelName: hotels.hotelName,
      });

    return hotel ?? null;
  }
}
