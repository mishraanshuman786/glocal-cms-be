
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";

import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  sql,
} from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";

import {
  itineraries,
  itineraryActivities,
  itineraryTemplates,
  itineraryTemplateDays,
} from "../../database/schema";

interface ListItineraryTemplatesParams {
  search?: string;
  status?: "ACTIVE" | "INACTIVE";
  page: number;
  limit: number;
}

interface ItineraryTemplateDayData {
  itineraryId: string;
}

interface CreateItineraryTemplateData {
  title: string;
  description?: string;
  status?: "ACTIVE" | "INACTIVE";
  createdBy?: string;
  days: ItineraryTemplateDayData[];
}

interface UpdateItineraryTemplateData {
  title?: string;
  description?: string | null;
  updatedBy?: string;
  days?: ItineraryTemplateDayData[];
}

@Injectable()
export class ItineraryTemplateRepository {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  private async validateActiveItineraries(
    tx: any,
    days: ItineraryTemplateDayData[],
  ) {
    const itineraryIds = [
      ...new Set(days.map((day) => day.itineraryId)),
    ];

    const selectedItineraries = await tx
      .select({
        id: itineraries.id,
        title: itineraries.title,
        status: itineraries.status,
      })
      .from(itineraries)
      .where(inArray(itineraries.id, itineraryIds));

    if (selectedItineraries.length !== itineraryIds.length) {
      const foundIds = new Set(
        selectedItineraries.map((item: any) => item.id),
      );

      const missingIds = itineraryIds.filter(
        (id) => !foundIds.has(id),
      );

      throw new NotFoundException(
        `Day itinerary not found: ${missingIds.join(", ")}`,
      );
    }

    const inactiveItineraries = selectedItineraries.filter(
      (item: any) => item.status !== "ACTIVE",
    );

    if (inactiveItineraries.length) {
      throw new BadRequestException(
        `Inactive day itineraries cannot be added to a template: ${inactiveItineraries
          .map((item: any) => item.title)
          .join(", ")}`,
      );
    }
  }

  async findAll(params: ListItineraryTemplatesParams) {
    const { search, status, page, limit } = params;

    const conditions = [];

    if (search?.trim()) {
      conditions.push(
        ilike(
          itineraryTemplates.title,
          `%${search.trim()}%`,
        ),
      );
    }

    if (status) {
      conditions.push(
        eq(itineraryTemplates.status, status),
      );
    }

    const where = conditions.length
      ? and(...conditions)
      : undefined;

    const offset = (page - 1) * limit;

    const [rows, totalResult] = await Promise.all([
      this.database.db
        .select({
          id: itineraryTemplates.id,
          title: itineraryTemplates.title,
          description: itineraryTemplates.description,
          status: itineraryTemplates.status,
          createdAt: itineraryTemplates.createdAt,
          updatedAt: itineraryTemplates.updatedAt,
          totalDays: sql<number>`
            count(${itineraryTemplateDays.id})::int
          `,
        })
        .from(itineraryTemplates)
        .leftJoin(
          itineraryTemplateDays,
          eq(
            itineraryTemplates.id,
            itineraryTemplateDays.templateId,
          ),
        )
        .where(where)
        .groupBy(itineraryTemplates.id)
        .orderBy(desc(itineraryTemplates.updatedAt))
        .limit(limit)
        .offset(offset),

      this.database.db
        .select({
          total: count(),
        })
        .from(itineraryTemplates)
        .where(where),
    ]);

    const total = totalResult[0]?.total ?? 0;

    const templateIds = rows.map((item) => item.id);

    const dayRows = templateIds.length
      ? await this.database.db
          .select({
            id: itineraryTemplateDays.id,
            templateId: itineraryTemplateDays.templateId,
            dayNumber: itineraryTemplateDays.dayNumber,
            itineraryId: itineraries.id,
            itineraryTitle: itineraries.title,
            itineraryDescription: itineraries.description,
          })
          .from(itineraryTemplateDays)
          .innerJoin(
            itineraries,
            eq(
              itineraryTemplateDays.itineraryId,
              itineraries.id,
            ),
          )
          .where(
            inArray(
              itineraryTemplateDays.templateId,
              templateIds,
            ),
          )
          .orderBy(itineraryTemplateDays.dayNumber)
      : [];

    const daysByTemplate = new Map<string, any[]>();

    for (const day of dayRows) {
      const existing =
        daysByTemplate.get(day.templateId) ?? [];

      existing.push({
        id: day.id,
        dayNumber: day.dayNumber,
        itineraryId: day.itineraryId,
        itineraryTitle: day.itineraryTitle,
        itineraryDescription: day.itineraryDescription,
      });

      daysByTemplate.set(day.templateId, existing);
    }

    const data = rows.map((template) => ({
      ...template,
      days: daysByTemplate.get(template.id) ?? [],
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
    const [template] = await this.database.db
      .select()
      .from(itineraryTemplates)
      .where(eq(itineraryTemplates.id, id))
      .limit(1);

    if (!template) {
      throw new NotFoundException(
        "Itinerary template not found",
      );
    }

    const days = await this.getTemplateDays(
      this.database.db,
      id,
    );

    return {
      ...template,
      totalDays: days.length,
      days,
    };
  }

  private async getTemplateDays(
    tx: any,
    templateId: string,
  ) {
    const dayRows = await tx
      .select({
        id: itineraryTemplateDays.id,
        dayNumber: itineraryTemplateDays.dayNumber,
        itineraryId: itineraries.id,
        itineraryTitle: itineraries.title,
        itineraryDescription: itineraries.description,
        itineraryStatus: itineraries.status,
      })
      .from(itineraryTemplateDays)
      .innerJoin(
        itineraries,
        eq(
          itineraryTemplateDays.itineraryId,
          itineraries.id,
        ),
      )
      .where(
        eq(itineraryTemplateDays.templateId, templateId),
      )
      .orderBy(itineraryTemplateDays.dayNumber);

    const itineraryIds = dayRows.map(
      (day: any) => day.itineraryId,
    );

    const activityRows = itineraryIds.length
      ? await tx
          .select({
            id: itineraryActivities.id,
            itineraryId: itineraryActivities.itineraryId,
            title: itineraryActivities.title,
            description: itineraryActivities.description,
            startTime: itineraryActivities.startTime,
            endTime: itineraryActivities.endTime,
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

    const activitiesByItinerary = new Map<string, any[]>();

    for (const activity of activityRows) {
      const existing =
        activitiesByItinerary.get(activity.itineraryId) ?? [];

      existing.push({
        id: activity.id,
        title: activity.title,
        description: activity.description,
        startTime: activity.startTime,
        endTime: activity.endTime,
        activityOrder: activity.activityOrder,
      });

      activitiesByItinerary.set(
        activity.itineraryId,
        existing,
      );
    }

    return dayRows.map((day: any) => ({
      id: day.id,
      dayNumber: day.dayNumber,
      itineraryId: day.itineraryId,
      itinerary: {
        id: day.itineraryId,
        title: day.itineraryTitle,
        description: day.itineraryDescription,
        status: day.itineraryStatus,
        totalActivities: (
          activitiesByItinerary.get(day.itineraryId) ?? []
        ).length,
        activities:
          activitiesByItinerary.get(day.itineraryId) ?? [],
      },
    }));
  }

  async create(data: CreateItineraryTemplateData) {
    return this.database.db.transaction(async (tx) => {
      await this.validateActiveItineraries(
        tx,
        data.days,
      );

      const [template] = await tx
        .insert(itineraryTemplates)
        .values({
          title: data.title,
          description: data.description,
          status: data.status ?? "ACTIVE",
          createdBy: data.createdBy,
          updatedBy: data.createdBy,
        })
        .returning();

      await tx
        .insert(itineraryTemplateDays)
        .values(
          data.days.map((day, index) => ({
            templateId: template.id,
            itineraryId: day.itineraryId,
            dayNumber: index + 1,
          })),
        );

      const days = await this.getTemplateDays(
        tx,
        template.id,
      );

      return {
        ...template,
        totalDays: days.length,
        days,
      };
    });
  }

  async update(
    id: string,
    data: UpdateItineraryTemplateData,
  ) {
    return this.database.db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: itineraryTemplates.id,
        })
        .from(itineraryTemplates)
        .where(eq(itineraryTemplates.id, id))
        .limit(1);

      if (!existing) {
        throw new NotFoundException(
          "Itinerary template not found",
        );
      }

      if (data.days !== undefined) {
        await this.validateActiveItineraries(
          tx,
          data.days,
        );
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
        .update(itineraryTemplates)
        .set(updateData)
        .where(eq(itineraryTemplates.id, id));

      if (data.days !== undefined) {
        await tx
          .delete(itineraryTemplateDays)
          .where(
            eq(itineraryTemplateDays.templateId, id),
          );

        await tx
          .insert(itineraryTemplateDays)
          .values(
            data.days.map((day, index) => ({
              templateId: id,
              itineraryId: day.itineraryId,
              dayNumber: index + 1,
            })),
          );
      }

      const [template] = await tx
        .select()
        .from(itineraryTemplates)
        .where(eq(itineraryTemplates.id, id))
        .limit(1);

      const days = await this.getTemplateDays(tx, id);

      return {
        ...template,
        totalDays: days.length,
        days,
      };
    });
  }

  async updateStatus(
    id: string,
    status: "ACTIVE" | "INACTIVE",
    updatedBy?: string,
  ) {
    const [updated] = await this.database.db
      .update(itineraryTemplates)
      .set({
        status,
        updatedBy,
        updatedAt: new Date(),
      })
      .where(eq(itineraryTemplates.id, id))
      .returning();

    if (!updated) {
      throw new NotFoundException(
        "Itinerary template not found",
      );
    }

    return this.findById(id);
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
      status: "ACTIVE",
      createdBy: userId,
      days: original.days.map((day: any) => ({
        itineraryId: day.itineraryId,
      })),
    });
  }

  async delete(id: string) {
    const [deleted] = await this.database.db
      .delete(itineraryTemplates)
      .where(eq(itineraryTemplates.id, id))
      .returning({
        id: itineraryTemplates.id,
      });

    if (!deleted) {
      throw new NotFoundException(
        "Itinerary template not found",
      );
    }

    return deleted;
  }
}
