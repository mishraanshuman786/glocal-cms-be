import { Injectable } from '@nestjs/common';
import { and, count, desc, eq, ilike, ne, sql } from 'drizzle-orm';

import { DatabaseService } from '../../database/database.service';
import { enquiryCategories } from '../../database/schema';

import type {
  CreateEnquiryCategoryDto,
  UpdateEnquiryCategoryDto,
  GetEnquiryCategoriesDto,
} from '../dto/enquiry-category.dto';

@Injectable()
export class EnquiryCategoriesRepository {
  constructor(private readonly database: DatabaseService) {}

  async findAll(query: GetEnquiryCategoriesDto) {
    const { search, isActive, page = 1, limit = 10 } = query;

    const conditions = [];

    if (search) {
      conditions.push(ilike(enquiryCategories.name, `%${search}%`));
    }

    if (typeof isActive === 'boolean') {
      conditions.push(eq(enquiryCategories.isActive, isActive));
    }

    const whereCondition =
      conditions.length > 0 ? and(...conditions) : undefined;

    const offset = (page - 1) * limit;

    const [data, totalResult] = await Promise.all([
      this.database.db
        .select()
        .from(enquiryCategories)
        .where(whereCondition)
        .orderBy(desc(enquiryCategories.createdAt))
        .limit(limit)
        .offset(offset),
      this.database.db
        .select({ total: count() })
        .from(enquiryCategories)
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

  async findById(id:string){
    const [category]=await this.database.db.select().from(enquiryCategories).where(eq(enquiryCategories.id, id)).limit(1);

    return category ?? null;

  }


  async findByName(name:string, excludeId?:string){
    const conditions=[
        sql`lower(${enquiryCategories.name})=lower(${name})`
    ];

       if (excludeId) {
      conditions.push(ne(enquiryCategories.id, excludeId));
    }

     const [category] = await this.database.db
      .select()
      .from(enquiryCategories)
      .where(and(...conditions))
      .limit(1);

    return category ?? null;


  }

   async create(payload: CreateEnquiryCategoryDto) {
    const [category] = await this.database.db
      .insert(enquiryCategories)
      .values({
        name: payload.name,
        color: payload.color,
        isActive: payload.isActive ?? true,
      })
      .returning();

    return category;
  }

  async update(
    id: string,
    payload: UpdateEnquiryCategoryDto,
  ) {
    const [category] = await this.database.db
      .update(enquiryCategories)
      .set({
        ...payload,
        updatedAt: new Date(),
      })
      .where(eq(enquiryCategories.id, id))
      .returning();

    return category ?? null;
  }

  async updateStatus(id: string, isActive: boolean) {
    const [category] = await this.database.db
      .update(enquiryCategories)
      .set({
        isActive,
        updatedAt: new Date(),
      })
      .where(eq(enquiryCategories.id, id))
      .returning();

    return category ?? null;
  }

  async delete(id: string) {
    const [category] = await this.database.db
      .delete(enquiryCategories)
      .where(eq(enquiryCategories.id, id))
      .returning();

    return category ?? null;
  }


}
