
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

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
  countries,
  itineraries,
  itineraryActivities,
  itineraryPlaces,
  places,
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
  countryId: string;
  placeIds: string[];
  createdBy?: string;
  activities: ItineraryActivityData[];
}

interface UpdateItineraryData {
  title?: string;
  description?: string;
  countryId?: string;
  placeIds?: string[];
  updatedBy?: string;
  activities?: ItineraryActivityData[];
}

@Injectable()
export class ItineraryRepository {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  private async validateLocation(
    tx: any,
    countryId: string,
    placeIds: string[],
  ) {
    const [country] = await tx
      .select({
        id: countries.id,
        name: countries.name,
        status: countries.status,
      })
      .from(countries)
      .where(eq(countries.id, countryId))
      .limit(1);

    if (!country || country.status !== 'ACTIVE') {
      throw new BadRequestException(
        'Selected country does not exist or is inactive',
      );
    }

    if (!placeIds.length) {
      throw new BadRequestException(
        'At least one place is required',
      );
    }

    const uniquePlaceIds = [...new Set(placeIds)];

    if (uniquePlaceIds.length !== placeIds.length) {
      throw new BadRequestException(
        'Duplicate places are not allowed',
      );
    }

    const selectedPlaces = await tx
      .select({
        id: places.id,
        name: places.name,
        countryId: places.countryId,
        status: places.status,
      })
      .from(places)
      .where(
  inArray(
    places.id,
    uniquePlaceIds as string[],
  ),
);

    if (selectedPlaces.length !== uniquePlaceIds.length) {
      throw new BadRequestException(
        'One or more selected places do not exist',
      );
    }

    const invalidPlace = selectedPlaces.find(
      (place: any) =>
        place.countryId !== countryId ||
        place.status !== 'ACTIVE',
    );

    if (invalidPlace) {
      throw new BadRequestException(
        'All selected places must be active and belong to the selected country',
      );
    }
  }

  private async getLocationData(
    db: any,
    itineraryIds: string[],
  ) {
    if (!itineraryIds.length) {
      return {
        countriesById: new Map(),
        placesByItinerary: new Map(),
      };
    }

    const itineraryRows = await db
      .select({
        id: itineraries.id,
        countryId: itineraries.countryId,
      })
      .from(itineraries)
      .where(inArray(itineraries.id, itineraryIds));

    const countryIds = [
      ...new Set(
        itineraryRows.map((item: any) => item.countryId),
      ),
    ];

    const countryRows = countryIds.length
      ? await db
          .select({
            id: countries.id,
            name: countries.name,
            countryCode: countries.countryCode,
          })
          .from(countries)
          .where(
  inArray(
    countries.id,
    countryIds as string[],
  ),
)
      : [];

    const placeRows = await db
      .select({
        itineraryId: itineraryPlaces.itineraryId,
        id: places.id,
        name: places.name,
        type: places.type,
      })
      .from(itineraryPlaces)
      .innerJoin(
        places,
        eq(itineraryPlaces.placeId, places.id),
      )
      .where(
        inArray(itineraryPlaces.itineraryId, itineraryIds),
      );

    const countriesById = new Map(
      countryRows.map((country: any) => [
        country.id,
        country,
      ]),
    );

    const placesByItinerary = new Map<string, any[]>();

    for (const place of placeRows) {
      const existing =
        placesByItinerary.get(place.itineraryId) ?? [];

      existing.push({
        id: place.id,
        name: place.name,
        type: place.type,
      });

      placesByItinerary.set(place.itineraryId, existing);
    }

    return {
      countriesById,
      placesByItinerary,
      itineraryRows,
    };
  }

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
          countryId: itineraries.countryId,
          createdAt: itineraries.createdAt,
          updatedAt: itineraries.updatedAt,
          totalActivities: sql<number>`
            count(distinct ${itineraryActivities.id})::int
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

    const activitiesByItinerary = new Map<string, any[]>();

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

    const locationData = await this.getLocationData(
      this.database.db,
      itineraryIds,
    );

    const data = rows.map((item) => ({
      ...item,
      country:
        locationData.countriesById.get(item.countryId) ?? null,
      places:
        locationData.placesByItinerary.get(item.id) ?? [],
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
    return this.findByIdWithTransaction(
      this.database.db,
      id,
    );
  }

  async create(data: CreateItineraryData) {
    return this.database.db.transaction(async (tx) => {
      await this.validateLocation(
        tx,
        data.countryId,
        data.placeIds,
      );

      const [itinerary] = await tx
        .insert(itineraries)
        .values({
          title: data.title,
          description: data.description,
          status: data.status ?? 'ACTIVE',
          countryId: data.countryId,
          createdBy: data.createdBy,
          updatedBy: data.createdBy,
        })
        .returning();

      await tx.insert(itineraryPlaces).values(
        data.placeIds.map((placeId) => ({
          itineraryId: itinerary.id,
          placeId,
        })),
      );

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
        .select()
        .from(itineraries)
        .where(eq(itineraries.id, id))
        .limit(1);

      if (!existing) {
        throw new NotFoundException('Itinerary not found');
      }

      const locationProvided =
        data.countryId !== undefined ||
        data.placeIds !== undefined;

      if (
        locationProvided &&
        (data.countryId === undefined ||
          data.placeIds === undefined)
      ) {
        throw new BadRequestException(
          'countryId and placeIds must be provided together when updating itinerary location',
        );
      }

      if (locationProvided) {
        await this.validateLocation(
          tx,
          data.countryId!,
          data.placeIds!,
        );

        await tx
          .delete(itineraryPlaces)
          .where(eq(itineraryPlaces.itineraryId, id));

        await tx.insert(itineraryPlaces).values(
          data.placeIds!.map((placeId) => ({
            itineraryId: id,
            placeId,
          })),
        );
      }

      const updateData: {
        title?: string;
        description?: string;
        countryId?: string;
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

      if (data.countryId !== undefined) {
        updateData.countryId = data.countryId;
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

    const [country] = await tx
      .select({
        id: countries.id,
        name: countries.name,
        countryCode: countries.countryCode,
      })
      .from(countries)
      .where(eq(countries.id, itinerary.countryId))
      .limit(1);

    const selectedPlaces = await tx
      .select({
        id: places.id,
        name: places.name,
        type: places.type,
      })
      .from(itineraryPlaces)
      .innerJoin(
        places,
        eq(itineraryPlaces.placeId, places.id),
      )
      .where(eq(itineraryPlaces.itineraryId, id));

    return {
      ...itinerary,
      country: country ?? null,
      places: selectedPlaces,
      totalActivities: activities.length,
      activities: activities.map((activity: any) => ({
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
      countryId: original.countryId,
      placeIds: original.places.map((place: any) => place.id),
      createdBy: userId,
      activities: original.activities.map((activity: any) => ({
        title: activity.title,
        description: activity.description ?? undefined,
        startTime: activity.startTime ?? undefined,
        endTime: activity.endTime ?? undefined,
      })),
    });
  }
}
