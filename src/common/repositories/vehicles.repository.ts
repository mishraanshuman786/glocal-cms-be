
import { Injectable } from "@nestjs/common";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  ne,
  or,
  sql,
} from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";
import { vehicles, vehicleTypes, states } from "../../database/schema";

import {
  CreateVehicleDto,
  UpdateVehicleDto,
  GetVehiclesQueryDto,
} from "../dto/vehicle.dto";

@Injectable()
export class VehiclesRepository {
  constructor(private readonly database: DatabaseService) {}

  private get db() {
    return this.database.db;
  }

  async vehicleTypeExists(vehicleTypeId: string): Promise<boolean> {
    const [vehicleType] = await this.db
      .select({ id: vehicleTypes.id })
      .from(vehicleTypes)
      .where(eq(vehicleTypes.id, vehicleTypeId))
      .limit(1);

    return !!vehicleType;
  }

  async stateExists(stateId: string): Promise<boolean> {
    const [state] = await this.db
      .select({ id: states.id })
      .from(states)
      .where(eq(states.id, stateId))
      .limit(1);

    return !!state;
  }

  async vehicleNumberExists(
    vehicleNumber: string,
    excludeId?: string,
  ): Promise<boolean> {
    const conditions = [
      sql`upper(${vehicles.vehicleNumber}) = upper(${vehicleNumber})`,
    ];

    if (excludeId) {
      conditions.push(ne(vehicles.id, excludeId));
    }

    const [existingVehicle] = await this.db
      .select({ id: vehicles.id })
      .from(vehicles)
      .where(and(...conditions))
      .limit(1);

    return !!existingVehicle;
  }

  async create(payload: CreateVehicleDto) {
    const [vehicle] = await this.db
      .insert(vehicles)
      .values({
        vehicleNumber: payload.vehicleNumber.trim().toUpperCase(),
        vehicleTypeId: payload.vehicleTypeId,
        seatingCapacity: payload.seatingCapacity,
        acType: payload.acType,
        modelMake: payload.modelMake.trim(),
        isActive: payload.isActive ?? true,
        operatorName: payload.operatorName.trim(),
        contactPerson: payload.contactPerson?.trim() || null,
        phone: payload.phone?.trim() || null,
        email: payload.email?.trim() || null,
        gstNumber: payload.gstNumber?.trim().toUpperCase() || null,
        city: payload.city.trim(),
        stateId: payload.stateId,
        ratePerKm:
          payload.ratePerKm !== undefined
            ? String(payload.ratePerKm)
            : null,
        ratePerDay:
          payload.ratePerDay !== undefined
            ? String(payload.ratePerDay)
            : null,
        notes: payload.notes?.trim() || null,
      })
      .returning();

    return vehicle;
  }

  async findAll(query: GetVehiclesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const offset = (page - 1) * limit;

    const conditions = [];

    if (query.search) {
      const searchTerm = `%${query.search}%`;

      conditions.push(
        or(
          ilike(vehicles.vehicleNumber, searchTerm),
          ilike(vehicles.modelMake, searchTerm),
          ilike(vehicles.operatorName, searchTerm),
          ilike(vehicles.contactPerson, searchTerm),
          ilike(vehicles.phone, searchTerm),
          ilike(vehicles.email, searchTerm),
          ilike(vehicles.gstNumber, searchTerm),
          ilike(vehicles.city, searchTerm),
          ilike(vehicleTypes.name, searchTerm),
          ilike(states.name, searchTerm),
        ),
      );
    }

    if (query.isActive !== undefined) {
      conditions.push(eq(vehicles.isActive, query.isActive));
    }

    const whereCondition = conditions.length
      ? and(...conditions)
      : undefined;

    const [totalResult] = await this.db
      .select({ total: count() })
      .from(vehicles)
      .leftJoin(
        vehicleTypes,
        eq(vehicles.vehicleTypeId, vehicleTypes.id),
      )
      .leftJoin(states, eq(vehicles.stateId, states.id))
      .where(whereCondition);

    const total = Number(totalResult.total);

    const rows = await this.db
      .select({
        id: vehicles.id,
        vehicleNumber: vehicles.vehicleNumber,
        vehicleTypeId: vehicles.vehicleTypeId,
        vehicleTypeName: vehicleTypes.name,
        seatingCapacity: vehicles.seatingCapacity,
        acType: vehicles.acType,
        modelMake: vehicles.modelMake,
        isActive: vehicles.isActive,
        operatorName: vehicles.operatorName,
        contactPerson: vehicles.contactPerson,
        phone: vehicles.phone,
        email: vehicles.email,
        gstNumber: vehicles.gstNumber,
        city: vehicles.city,
        stateId: vehicles.stateId,
        stateName: states.name,
        ratePerKm: vehicles.ratePerKm,
        ratePerDay: vehicles.ratePerDay,
        notes: vehicles.notes,
        createdAt: vehicles.createdAt,
        updatedAt: vehicles.updatedAt,
      })
      .from(vehicles)
      .leftJoin(
        vehicleTypes,
        eq(vehicles.vehicleTypeId, vehicleTypes.id),
      )
      .leftJoin(states, eq(vehicles.stateId, states.id))
      .where(whereCondition)
      .orderBy(desc(vehicles.createdAt), asc(vehicles.vehicleNumber))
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
    const [vehicle] = await this.db
      .select({
        id: vehicles.id,
        vehicleNumber: vehicles.vehicleNumber,
        vehicleTypeId: vehicles.vehicleTypeId,
        vehicleTypeName: vehicleTypes.name,
        seatingCapacity: vehicles.seatingCapacity,
        acType: vehicles.acType,
        modelMake: vehicles.modelMake,
        isActive: vehicles.isActive,
        operatorName: vehicles.operatorName,
        contactPerson: vehicles.contactPerson,
        phone: vehicles.phone,
        email: vehicles.email,
        gstNumber: vehicles.gstNumber,
        city: vehicles.city,
        stateId: vehicles.stateId,
        stateName: states.name,
        ratePerKm: vehicles.ratePerKm,
        ratePerDay: vehicles.ratePerDay,
        notes: vehicles.notes,
        createdAt: vehicles.createdAt,
        updatedAt: vehicles.updatedAt,
      })
      .from(vehicles)
      .leftJoin(
        vehicleTypes,
        eq(vehicles.vehicleTypeId, vehicleTypes.id),
      )
      .leftJoin(states, eq(vehicles.stateId, states.id))
      .where(eq(vehicles.id, id))
      .limit(1);

    return vehicle ?? null;
  }

  async update(id: string, payload: UpdateVehicleDto) {
    const updateData: Partial<typeof vehicles.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (payload.vehicleNumber !== undefined) {
      updateData.vehicleNumber = payload.vehicleNumber.trim().toUpperCase();
    }

    if (payload.vehicleTypeId !== undefined) {
      updateData.vehicleTypeId = payload.vehicleTypeId;
    }

    if (payload.seatingCapacity !== undefined) {
      updateData.seatingCapacity = payload.seatingCapacity;
    }

    if (payload.acType !== undefined) {
      updateData.acType = payload.acType;
    }

    if (payload.modelMake !== undefined) {
      updateData.modelMake = payload.modelMake.trim();
    }

    if (payload.isActive !== undefined) {
      updateData.isActive = payload.isActive;
    }

    if (payload.operatorName !== undefined) {
      updateData.operatorName = payload.operatorName.trim();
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

    if (payload.gstNumber !== undefined) {
      updateData.gstNumber =
        payload.gstNumber.trim().toUpperCase() || null;
    }

    if (payload.city !== undefined) {
      updateData.city = payload.city.trim();
    }

    if (payload.stateId !== undefined) {
      updateData.stateId = payload.stateId;
    }

    if (payload.ratePerKm !== undefined) {
      updateData.ratePerKm = String(payload.ratePerKm);
    }

    if (payload.ratePerDay !== undefined) {
      updateData.ratePerDay = String(payload.ratePerDay);
    }

    if (payload.notes !== undefined) {
      updateData.notes = payload.notes.trim() || null;
    }

    const [vehicle] = await this.db
      .update(vehicles)
      .set(updateData)
      .where(eq(vehicles.id, id))
      .returning();

    return vehicle ?? null;
  }

  async updateStatus(id: string, isActive: boolean) {
    const [vehicle] = await this.db
      .update(vehicles)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(vehicles.id, id))
      .returning();

    return vehicle ?? null;
  }

  async delete(id: string) {
    const [vehicle] = await this.db
      .delete(vehicles)
      .where(eq(vehicles.id, id))
      .returning({
        id: vehicles.id,
        vehicleNumber: vehicles.vehicleNumber,
      });

    return vehicle ?? null;
  }
}
