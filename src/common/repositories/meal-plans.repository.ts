
import { Injectable } from "@nestjs/common";
import {
  and,
  asc,
  count,
  eq,
  ilike,
  ne,
  sql,
} from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";
import { mealPlans } from "../../database/schema";


import {
  CreateMealPlanDto,
  GetMealPlansDto,
  UpdateMealPlanDto,
} from "../dto/meal-plan.dto";

@Injectable()
export class MealPlansRepository {
  constructor(private readonly database: DatabaseService) {}

  async findAll(query: GetMealPlansDto) {
    const {
      search,
      isActive,
      page = 1,
      limit = 10,
    } = query;

    const conditions = [];

    if (search) {
      conditions.push(ilike(mealPlans.name, `%${search}%`));
    }

    if (isActive !== undefined) {
      conditions.push(eq(mealPlans.isActive, isActive));
    }

    const whereCondition = conditions.length
      ? and(...conditions)
      : undefined;

    const offset = (page - 1) * limit;

    const [data, totalResult] = await Promise.all([
      this.database.db
        .select()
        .from(mealPlans)
        .where(whereCondition)
        .orderBy(asc(mealPlans.createdAt))
        .limit(limit)
        .offset(offset),

      this.database.db
        .select({ total: count() })
        .from(mealPlans)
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
    const result = await this.database.db
      .select()
      .from(mealPlans)
      .where(eq(mealPlans.id, id))
      .limit(1);

    return result[0] ?? null;
  }

  async findByName(name: string, excludeId?: string) {
    const nameCondition = sql`
      lower(${mealPlans.name}) = ${name.toLowerCase()}
    `;

    const condition = excludeId
      ? and(nameCondition, ne(mealPlans.id, excludeId))
      : nameCondition;

    const result = await this.database.db
      .select()
      .from(mealPlans)
      .where(condition)
      .limit(1);

    return result[0] ?? null;
  }

  async create(payload: CreateMealPlanDto) {
    const result = await this.database.db
      .insert(mealPlans)
      .values({
        name: payload.name,
        ...(payload.isActive !== undefined && {
          isActive: payload.isActive,
        }),
      })
      .returning();

    return result[0];
  }

  async update(id: string, payload: UpdateMealPlanDto) {
    const result = await this.database.db
      .update(mealPlans)
      .set({
        ...payload,
        updatedAt: new Date(),
      })
      .where(eq(mealPlans.id, id))
      .returning();

    return result[0] ?? null;
  }

  async updateStatus(id: string, isActive: boolean) {
    const result = await this.database.db
      .update(mealPlans)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(mealPlans.id, id))
      .returning();

    return result[0] ?? null;
  }

  async delete(id: string) {
    const result = await this.database.db
      .delete(mealPlans)
      .where(eq(mealPlans.id, id))
      .returning({
        id: mealPlans.id,
        name: mealPlans.name,
      });

    return result[0] ?? null;
  }
}
