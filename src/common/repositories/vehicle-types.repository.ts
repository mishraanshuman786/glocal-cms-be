import { Injectable } from '@nestjs/common';

import { and, asc, count, eq, ilike, ne, sql } from 'drizzle-orm';

import type { SQL } from 'drizzle-orm';
import { DatabaseService } from '../../database/database.service';
import { vehicleTypes } from '../../database/schema';

import type {
  CreateVehicleTypeDto,
  GetVehicleTypesDto,
  UpdateVehicleTypeDto,
} from '../../common/dto/vehicle-type.dto';

@Injectable()
export class VehicleTypesRepository {
  constructor(private readonly database: DatabaseService) {}

  async findAll(query: GetVehicleTypesDto) {
    const { search, isActive, page = 1, limit = 10 } = query;

    const conditions: SQL[] = [];

    if (search) {
      conditions.push(ilike(vehicleTypes.name, `%${search}%`));
    }

    if (typeof isActive === 'boolean') {
      conditions.push(eq(vehicleTypes.isActive, isActive));
    }

    const whereCondition = conditions.length ? and(...conditions) : undefined;

    const offset = (page - 1) * limit;

    const [data, totalResult] = await Promise.all([
      this.database.db
        .select()
        .from(vehicleTypes)
        .where(whereCondition)
        .orderBy(asc(vehicleTypes.name))
        .limit(limit)
        .offset(offset),

      this.database.db
        .select({
          total: count(),
        })
        .from(vehicleTypes)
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
    const [vehicleType] = await this.database.db
      .select()
      .from(vehicleTypes)
      .where(eq(vehicleTypes.id, id))
      .limit(1);

    return vehicleType ?? null;
  }

  async findByName(name: string, excludeId?: string) {
    const conditions: SQL[] = [
      sql`lower(${vehicleTypes.name}) = lower(${name})`,
    ];

    if (excludeId) {
      conditions.push(ne(vehicleTypes.id, excludeId));
    }

    const [vehicleType] = await this.database.db
      .select()
      .from(vehicleTypes)
      .where(and(...conditions))
      .limit(1);

    return vehicleType ?? null;
  }

  async create(payload: CreateVehicleTypeDto) {
    const [vehicleType] = await this.database.db
      .insert(vehicleTypes)
      .values(payload)
      .returning();

    return vehicleType;
  }

  async update(id: string, payload: UpdateVehicleTypeDto) {
    const [vehicleType] = await this.database.db
      .update(vehicleTypes)
      .set({
        ...payload,
        updatedAt: new Date(),
      })
      .where(eq(vehicleTypes.id, id))
      .returning();

    return vehicleType ?? null;
  }

  async updateStatus(id: string, isActive: boolean) {
    const [vehicleType] = await this.database.db
      .update(vehicleTypes)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(vehicleTypes.id, id))
      .returning();

    return vehicleType ?? null;
  }

  async delete(id: string) {
  const [vehicleType] = await this.database.db
    .delete(vehicleTypes)
    .where(eq(vehicleTypes.id, id))
    .returning({
      id: vehicleTypes.id,
      name: vehicleTypes.name,
    });

  return vehicleType ?? null;
}
}
