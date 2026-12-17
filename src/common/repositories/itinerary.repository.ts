
import { Injectable, NotFoundException } from '@nestjs/common';

import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  sql,
} from 'drizzle-orm';

import { DatabaseService } from '../../database/database.service';

import {
  itineraries,
  itineraryActivities,
} from '../../database/schema';

interface ListItinerariesParams {
  search?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  page: number;
  limit: number;
}

interface ItineraryActivityData {
  title: string;
  description?: string;
  startTime?: string;
  endTime?: string;
}

interface CreateItineraryData {
  title: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  createdBy?: string;
  activities: ItineraryActivityData[];
}

interface UpdateItineraryData {
  title?: string;
  description?: string;
  updatedBy?: string;
  activities?: ItineraryActivityData[];
}

@Injectable()
export class ItineraryRepository {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  async findAll(params: ListItinerariesParams) {
    const { search, status, page, limit } = params;

    const conditions = [];

    if (search?.trim()) {
      conditions.push(
        ilike(itineraries.title, `%${search.trim()}%`),
      );
    }

    if (status) {
      conditions.push(eq(itineraries.status, status));
    }

    const where = conditions.length
      ? and(...conditions)
      : undefined;

    const offset = (page - 1) * limit;

    const [rows, totalResult] = await Promise.all([
      this.database.db
        .select({
          id: itineraries.id,
          title: itineraries.title,
          description: itineraries.description,
          status: itineraries.status,
          createdAt: itineraries.createdAt,
          updatedAt: itineraries.updatedAt,

          totalActivities: sql<number>`
            count(${itineraryActivities.id})::int
          `,
        })
        .from(itineraries)
        .leftJoin(
          itineraryActivities,
          eq(
            itineraries.id,
            itineraryActivities.itineraryId,
          ),
        )
        .where(where)
        .groupBy(itineraries.id)
        .orderBy(desc(itineraries.updatedAt))
        .limit(limit)
        .offset(offset),

      this.database.db
        .select({
          total: count(),
        })
        .from(itineraries)
        .where(where),
    ]);

    const total = totalResult[0]?.total ?? 0;

    const itineraryIds = rows.map((item) => item.id);

    const activityRows = itineraryIds.length
      ? await this.database.db
          .select({
            id: itineraryActivities.id,
            itineraryId: itineraryActivities.itineraryId,
            title: itineraryActivities.title,
            activityOrder: itineraryActivities.activityOrder,
          })
          .from(itineraryActivities)
          .where(
            inArray(
              itineraryActivities.itineraryId,
              itineraryIds,
            ),
          )
          .orderBy(itineraryActivities.activityOrder)
      : [];

    const activitiesByItinerary = new Map<
      string,
      {
        id: string;
        title: string;
        order: number;
      }[]
    >();

    for (const activity of activityRows) {
      const existing =
        activitiesByItinerary.get(activity.itineraryId) ?? [];

      existing.push({
        id: activity.id,
        title: activity.title,
        order: activity.activityOrder,
      });

      activitiesByItinerary.set(
        activity.itineraryId,
        existing,
      );
    }

    const data = rows.map((item) => ({
      ...item,
      activities: (
        activitiesByItinerary.get(item.id) ?? []
      ).slice(0, 3),
    }));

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
    const [itinerary] = await this.database.db
      .select()
      .from(itineraries)
      .where(eq(itineraries.id, id))
      .limit(1);

    if (!itinerary) {
      throw new NotFoundException('Itinerary not found');
    }

    const activities = await this.database.db
      .select()
      .from(itineraryActivities)
      .where(
        eq(itineraryActivities.itineraryId, id),
      )
      .orderBy(itineraryActivities.activityOrder);

    return {
      ...itinerary,
      totalActivities: activities.length,
      activities: activities.map((activity) => ({
        id: activity.id,
        title: activity.title,
        description: activity.description,
        startTime: activity.startTime,
        endTime: activity.endTime,
        order: activity.activityOrder,
        createdAt: activity.createdAt,
        updatedAt: activity.updatedAt,
      })),
    };
  }

  async create(data: CreateItineraryData) {
    return this.database.db.transaction(async (tx) => {
      const [itinerary] = await tx
        .insert(itineraries)
        .values({
          title: data.title,
          description: data.description,
          status: data.status ?? 'ACTIVE',
          createdBy: data.createdBy,
          updatedBy: data.createdBy,
        })
        .returning();

      if (data.activities.length) {
        await tx
          .insert(itineraryActivities)
          .values(
            data.activities.map((activity, index) => ({
              itineraryId: itinerary.id,
              title: activity.title,
              description: activity.description,
              startTime: activity.startTime,
              endTime: activity.endTime,
              activityOrder: index + 1,
            })),
          );
      }

      return this.findByIdWithTransaction(
        tx,
        itinerary.id,
      );
    });
  }

  async update(
    id: string,
    data: UpdateItineraryData,
  ) {
    return this.database.db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: itineraries.id,
        })
        .from(itineraries)
        .where(eq(itineraries.id, id))
        .limit(1);

      if (!existing) {
        throw new NotFoundException('Itinerary not found');
      }

      const updateData: {
        title?: string;
        description?: string | null;
        updatedBy?: string;
        updatedAt: Date;
      } = {
        updatedAt: new Date(),
        updatedBy: data.updatedBy,
      };

      if (data.title !== undefined) {
        updateData.title = data.title;
      }

      if (data.description !== undefined) {
        updateData.description = data.description;
      }

      await tx
        .update(itineraries)
        .set(updateData)
        .where(eq(itineraries.id, id));

      if (data.activities !== undefined) {
        await tx
          .delete(itineraryActivities)
          .where(
            eq(itineraryActivities.itineraryId, id),
          );

        if (data.activities.length) {
          await tx
            .insert(itineraryActivities)
            .values(
              data.activities.map((activity, index) => ({
                itineraryId: id,
                title: activity.title,
                description: activity.description,
                startTime: activity.startTime,
                endTime: activity.endTime,
                activityOrder: index + 1,
              })),
            );
        }
      }

      return this.findByIdWithTransaction(tx, id);
    });
  }

  async findByIdWithTransaction(
    tx: any,
    id: string,
  ) {
    const [itinerary] = await tx
      .select()
      .from(itineraries)
      .where(eq(itineraries.id, id))
      .limit(1);

    if (!itinerary) {
      throw new NotFoundException('Itinerary not found');
    }

    const activities = await tx
      .select()
      .from(itineraryActivities)
      .where(
        eq(itineraryActivities.itineraryId, id),
      )
      .orderBy(itineraryActivities.activityOrder);

    return {
      ...itinerary,
      totalActivities: activities.length,
      activities: activities.map((activity: any) => ({
        id: activity.id,
        title: activity.title,
        description: activity.description,
        startTime: activity.startTime,
        endTime: activity.endTime,
        order: activity.activityOrder,
      })),
    };
  }

  async updateStatus(
    id: string,
    status: 'ACTIVE' | 'INACTIVE',
    updatedBy?: string,
  ) {
    const [updated] = await this.database.db
      .update(itineraries)
      .set({
        status,
        updatedBy,
        updatedAt: new Date(),
      })
      .where(eq(itineraries.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundException('Itinerary not found');
    }

    return updated;
  }

  async copy(
    id: string,
    title: string,
    userId: string,
  ) {
    const original = await this.findById(id);

    return this.create({
      title,
      description: original.description ?? undefined,
      status: 'ACTIVE',
      createdBy: userId,
      activities: original.activities.map((activity) => ({
        title: activity.title,
        description: activity.description ?? undefined,
        startTime: activity.startTime ?? undefined,
        endTime: activity.endTime ?? undefined,
      })),
    });
  }
}
