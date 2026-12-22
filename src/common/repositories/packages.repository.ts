import { BadRequestException, Injectable } from '@nestjs/common';

import { and, count, desc, eq, ilike, inArray } from 'drizzle-orm';

import { DatabaseService } from '../../database/database.service';

import {
  packages,
  packageDestinations,
  packageDays,
  packageTransfers,
  packageHotels,
  packagePassengerRooms,
  countries,
  places,
  hotels,
  itineraries,
  itineraryActivities,
  itineraryTemplates,
  itineraryTemplateDays,
} from '../../database/schema';

import type {
  CreatePackageDto,
  GetPackagesDto,
  UpdatePackageDto,
  PackageStatus,
} from '../dto/package.dto';

type ItinerarySnapshot = {
  title: string;
  description: string | null;
  activities: {
    id: string;
    title: string;
    description: string | null;
    startTime: string | null;
    endTime: string | null;
    activityOrder: number;
  }[];
};

type PackageDayAssignment = {
  packageId: string;
  dayNumber: number;
  itineraryId: string;
  itinerarySnapshot: ItinerarySnapshot;
};

type ApplyItineraryTemplateResult =
  | null
  | { empty: true }
  | {
      durationMismatch: {
        packageDays: number;
        templateDays: number;
      };
    }
  | { invalidTemplateDays: true }
  | { invalidItineraryId: string }
  | {
      success: true;
      days: PackageDayAssignment[];
    };

type AssignItineraryDaysResult =
  | null
  | { invalidDayAssignments: true }
  | { invalidItineraryId: string }
  | {
      success: true;
      days: PackageDayAssignment[];
    };

type ReplaceTransfersResult =
  | null
  | { invalidDayNumber: number }
  | {
      success: true;
      transfers: {
        dayNumber: number;
        vehicleTypeId: string;
        pickupLocation: string;
        dropLocation: string;
        description?: string;
        displayOrder?: number;
      }[];
    };

@Injectable()
export class PackagesRepository {
  constructor(private readonly database: DatabaseService) {}

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  private calculateNights(checkInDate: string, checkOutDate: string): number {
    const checkIn = Date.parse(`${checkInDate}T00:00:00Z`);
    const checkOut = Date.parse(`${checkOutDate}T00:00:00Z`);

    if (
      Number.isNaN(checkIn) ||
      Number.isNaN(checkOut) ||
      checkOut <= checkIn
    ) {
      throw new BadRequestException(
        'Check-out date must be after check-in date.',
      );
    }

    return Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  }

  private async validateCountryAndDestinations(
    tx: any,
    countryId: string,
    destinations: CreatePackageDto['destinations'],
  ) {
    const [country] = await tx
      .select({
        id: countries.id,
        name: countries.name,
      })
      .from(countries)
      .where(and(eq(countries.id, countryId), eq(countries.status, 'ACTIVE')))
      .limit(1);

    if (!country) {
      throw new BadRequestException(
        'Selected country does not exist or is inactive.',
      );
    }

    const placeIds = [
      ...new Set(destinations.map((destination) => destination.placeId)),
    ];

    const selectedPlaces = await tx
      .select({
        id: places.id,
        name: places.name,
        countryId: places.countryId,
      })
      .from(places)
      .where(and(inArray(places.id, placeIds), eq(places.status, 'ACTIVE')));

    if (selectedPlaces.length !== placeIds.length) {
      throw new BadRequestException(
        'One or more selected places do not exist or are inactive.',
      );
    }

    const invalidPlace = selectedPlaces.find(
      (place: { countryId: string }) => place.countryId !== countryId,
    );

    if (invalidPlace) {
      throw new BadRequestException(
        'All destinations must belong to the selected country.',
      );
    }

    return {
      country,
      selectedPlaces,
    };
  }

  private async validateHotels(
    tx: any,
    destinations: CreatePackageDto['destinations'],
  ) {
    const hotelAssignments = destinations
      .filter((destination) => destination.hotelId)
      .map((destination) => ({
        placeId: destination.placeId,
        hotelId: destination.hotelId!,
      }));

    if (hotelAssignments.length === 0) {
      return;
    }

    const hotelIds = [...new Set(hotelAssignments.map((item) => item.hotelId))];

    const selectedHotels = await tx
      .select({
        id: hotels.id,
        placeId: hotels.placeId,
      })
      .from(hotels)
      .where(and(inArray(hotels.id, hotelIds), eq(hotels.isActive, true)));

    if (selectedHotels.length !== hotelIds.length) {
      throw new BadRequestException(
        'One or more selected hotels do not exist or are inactive.',
      );
    }

    for (const assignment of hotelAssignments) {
      const hotel = selectedHotels.find(
        (item: { id: string }) => item.id === assignment.hotelId,
      );

      if (!hotel || hotel.placeId !== assignment.placeId) {
        throw new BadRequestException(
          'Selected hotel must belong to its destination place.',
        );
      }
    }
  }

  private async insertDestinations(
    tx: any,
    packageId: string,
    destinations: CreatePackageDto['destinations'],
  ) {
    const destinationRows = destinations.map((destination, index) => {
      const nights = this.calculateNights(
        destination.checkInDate,
        destination.checkOutDate,
      );

      return {
        packageId,
        destinationName: '',
        placeId: destination.placeId,
        checkInDate: destination.checkInDate,
        checkOutDate: destination.checkOutDate,
        nights,
        displayOrder: destination.displayOrder ?? index + 1,
      };
    });

    const placeIds = [...new Set(destinations.map((item) => item.placeId))];

    const selectedPlaces = await tx
      .select({
        id: places.id,
        name: places.name,
      })
      .from(places)
      .where(inArray(places.id, placeIds));

    const rowsWithNames = destinationRows.map((row, index) => {
      const place = selectedPlaces.find(
        (item: { id: string }) => item.id === row.placeId,
      );

      return {
        ...row,
        destinationName: place?.name ?? '',
      };
    });

    const insertedDestinations = await tx
      .insert(packageDestinations)
      .values(rowsWithNames)
      .returning();

    const hotelRows = insertedDestinations.flatMap(
      (destination: { id: string }, index: number) => {
        const hotelId = destinations[index].hotelId;

        if (!hotelId) {
          return [];
        }

        return [
          {
            packageId,
            packageDestinationId: destination.id,
            hotelId,
          },
        ];
      },
    );

    if (hotelRows.length > 0) {
      await tx.insert(packageHotels).values(hotelRows);
    }

    return {
      destinations: insertedDestinations,
      totalNights: destinationRows.reduce(
        (sum, destination) => sum + destination.nights,
        0,
      ),
    };
  }

  private async replacePassengerRooms(
    tx: any,
    packageId: string,
    passengerRooms: CreatePackageDto['passengerRooms'],
  ) {
    await tx
      .delete(packagePassengerRooms)
      .where(eq(packagePassengerRooms.packageId, packageId));

    if (passengerRooms.length === 0) {
      throw new BadRequestException('At least one passenger room is required.');
    }

    await tx.insert(packagePassengerRooms).values(
      passengerRooms.map((room) => ({
        packageId,
        roomNumber: room.roomNumber,
        adults: room.adults,
        children: room.children,
      })),
    );
  }

  // --------------------------------------------------
  // CREATE PACKAGE
  // --------------------------------------------------

  async create(payload: CreatePackageDto) {
    return this.database.db.transaction(async (tx) => {
      await this.validateCountryAndDestinations(
        tx,
        payload.countryId,
        payload.destinations,
      );

      await this.validateHotels(tx, payload.destinations);

      const destinationResult = await this.insertDestinationsPreview(
        tx,
        payload.destinations,
      );

      const totalNights = destinationResult.totalNights;
      const totalDays = totalNights + 1;

      const [created] = await tx
        .insert(packages)
        .values({
          title: payload.title,
          description: payload.description,
          countryId: payload.countryId,
          travelDate: payload.travelDate,
          priceLabel: payload.priceLabel,
          price: payload.price,
          serviceType: payload.serviceType ?? 'COMPLETE_PACKAGE',
          totalDays,
          totalNights,
          status: payload.status ?? 'ACTIVE',
        })
        .returning();

      await this.insertDestinations(tx, created.id, payload.destinations);

      await this.replacePassengerRooms(tx, created.id, payload.passengerRooms);

      return created;
    });
  }

  private async insertDestinationsPreview(
    tx: any,
    destinations: CreatePackageDto['destinations'],
  ) {
    const totalNights = destinations.reduce(
      (sum, destination) =>
        sum +
        this.calculateNights(destination.checkInDate, destination.checkOutDate),
      0,
    );

    return { totalNights };
  }

  // --------------------------------------------------
  // GET ALL PACKAGES
  // --------------------------------------------------

  async findAll(query: GetPackagesDto) {
    const { search, status, page = 1, limit = 10 } = query;

    const conditions = [];

    if (search) {
      conditions.push(ilike(packages.title, `%${search}%`));
    }

    if (status) {
      conditions.push(eq(packages.status, status));
    }

    const whereCondition =
      conditions.length > 0 ? and(...conditions) : undefined;

    const offset = (page - 1) * limit;

    const [items, totalResult] = await Promise.all([
      this.database.db
        .select()
        .from(packages)
        .where(whereCondition)
        .orderBy(desc(packages.createdAt))
        .limit(limit)
        .offset(offset),

      this.database.db
        .select({ total: count() })
        .from(packages)
        .where(whereCondition),
    ]);

    const total = Number(totalResult[0]?.total ?? 0);

    return {
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // --------------------------------------------------
  // GET PACKAGE BY ID
  // --------------------------------------------------

  async findById(id: string) {
    const [packageRecord] = await this.database.db
      .select()
      .from(packages)
      .where(eq(packages.id, id))
      .limit(1);

    if (!packageRecord) {
      return null;
    }

    const [destinations, days, transfers, passengerRooms, hotelAssignments] =
      await Promise.all([
        this.database.db
          .select({
            id: packageDestinations.id,
            packageId: packageDestinations.packageId,
            destinationName: packageDestinations.destinationName,
            placeId: packageDestinations.placeId,
            checkInDate: packageDestinations.checkInDate,
            checkOutDate: packageDestinations.checkOutDate,
            nights: packageDestinations.nights,
            displayOrder: packageDestinations.displayOrder,
            placeName: places.name,
          })
          .from(packageDestinations)
          .leftJoin(places, eq(packageDestinations.placeId, places.id))
          .where(eq(packageDestinations.packageId, id))
          .orderBy(packageDestinations.displayOrder),

        this.database.db
          .select()
          .from(packageDays)
          .where(eq(packageDays.packageId, id))
          .orderBy(packageDays.dayNumber),

        this.database.db
          .select()
          .from(packageTransfers)
          .where(eq(packageTransfers.packageId, id))
          .orderBy(packageTransfers.dayNumber, packageTransfers.displayOrder),

        this.database.db
          .select()
          .from(packagePassengerRooms)
          .where(eq(packagePassengerRooms.packageId, id))
          .orderBy(packagePassengerRooms.roomNumber),

        this.database.db
          .select({
            id: packageHotels.id,
            packageId: packageHotels.packageId,
            packageDestinationId: packageHotels.packageDestinationId,
            hotelId: packageHotels.hotelId,
            hotelName: hotels.hotelName,
          })
          .from(packageHotels)
          .innerJoin(hotels, eq(packageHotels.hotelId, hotels.id))
          .where(eq(packageHotels.packageId, id)),
      ]);

    const destinationsWithHotels = destinations.map((destination) => ({
      ...destination,
      hotel:
        hotelAssignments.find(
          (item) => item.packageDestinationId === destination.id,
        ) ?? null,
    }));

    return {
      ...packageRecord,
      destinations: destinationsWithHotels,
      passengerRooms,
      days,
      transfers,
    };
  }

  // --------------------------------------------------
  // UPDATE PACKAGE
  // --------------------------------------------------

  async update(id: string, payload: UpdatePackageDto) {
    return this.database.db.transaction(async (tx) => {
      const { destinations, passengerRooms, ...packagePayload } = payload;

      const [existingPackage] = await tx
        .select()
        .from(packages)
        .where(eq(packages.id, id))
        .limit(1);

      if (!existingPackage) {
        return null;
      }

      const nextCountryId =
        packagePayload.countryId ?? existingPackage.countryId;

      if (destinations) {
        if (!nextCountryId) {
          throw new BadRequestException(
            'A country must be selected before adding destinations.',
          );
        }

        await this.validateCountryAndDestinations(
          tx,
          nextCountryId,
          destinations as CreatePackageDto['destinations'],
        );

        await this.validateHotels(
          tx,
          destinations as CreatePackageDto['destinations'],
        );

        const { totalNights } = await this.insertDestinationsPreview(
          tx,
          destinations as CreatePackageDto['destinations'],
        );

        const newTotalDays = totalNights + 1;

        if (newTotalDays !== existingPackage.totalDays) {
          const [existingDay] = await tx
            .select({ id: packageDays.id })
            .from(packageDays)
            .where(eq(packageDays.packageId, id))
            .limit(1);

          const [existingTransfer] = await tx
            .select({ id: packageTransfers.id })
            .from(packageTransfers)
            .where(eq(packageTransfers.packageId, id))
            .limit(1);

          if (existingDay || existingTransfer) {
            throw new BadRequestException(
              'Package duration cannot be changed after itineraries or transfers have been assigned. Update those assignments first.',
            );
          }
        }

        await tx
          .delete(packageDestinations)
          .where(eq(packageDestinations.packageId, id));

        await this.insertDestinations(
          tx,
          id,
          destinations as CreatePackageDto['destinations'],
        );

        Object.assign(packagePayload, {
          totalNights,
          totalDays: newTotalDays,
        });
      } else if (packagePayload.countryId) {
        const [country] = await tx
          .select({ id: countries.id })
          .from(countries)
          .where(
            and(
              eq(countries.id, packagePayload.countryId),
              eq(countries.status, 'ACTIVE'),
            ),
          )
          .limit(1);

        if (!country) {
          throw new BadRequestException(
            'Selected country does not exist or is inactive.',
          );
        }

        const existingPlaces = await tx
          .select({ countryId: places.countryId })
          .from(packageDestinations)
          .innerJoin(places, eq(packageDestinations.placeId, places.id))
          .where(eq(packageDestinations.packageId, id));

        if (
          existingPlaces.some(
            (place) => place.countryId !== packagePayload.countryId,
          )
        ) {
          throw new BadRequestException(
            "The selected country does not match the package's existing destinations. Update destinations as well.",
          );
        }
      }

      if (passengerRooms) {
        await this.replacePassengerRooms(tx, id, passengerRooms);
      }

      if (Object.keys(packagePayload).length > 0) {
        const [updated] = await tx
          .update(packages)
          .set({
            ...packagePayload,
            updatedAt: new Date(),
          })
          .where(eq(packages.id, id))
          .returning();

        return updated ?? existingPackage;
      }

      return existingPackage;
    });
  }

  // --------------------------------------------------
  // UPDATE PACKAGE STATUS
  // --------------------------------------------------

  async updateStatus(id: string, status: PackageStatus) {
    const [result] = await this.database.db
      .update(packages)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(eq(packages.id, id))
      .returning();

    return result ?? null;
  }

  // --------------------------------------------------
  // DELETE PACKAGE
  // --------------------------------------------------

  async delete(id: string) {
    const [result] = await this.database.db
      .delete(packages)
      .where(eq(packages.id, id))
      .returning({
        id: packages.id,
        title: packages.title,
      });

    return result ?? null;
  }

  // --------------------------------------------------
  // GET ACTIVE ITINERARY WITH SNAPSHOT
  // --------------------------------------------------

  async findActiveItinerarySnapshot(
    tx: Parameters<Parameters<typeof this.database.db.transaction>[0]>[0],
    itineraryId: string,
  ): Promise<ItinerarySnapshot | null> {
    const [itinerary] = await tx
      .select()
      .from(itineraries)
      .where(
        and(eq(itineraries.id, itineraryId), eq(itineraries.status, 'ACTIVE')),
      )
      .limit(1);

    if (!itinerary) {
      return null;
    }

    const activities = await tx
      .select()
      .from(itineraryActivities)
      .where(eq(itineraryActivities.itineraryId, itineraryId))
      .orderBy(itineraryActivities.activityOrder);

    return {
      title: itinerary.title,
      description: itinerary.description,
      activities: activities.map((activity) => ({
        id: activity.id,
        title: activity.title,
        description: activity.description,
        startTime: activity.startTime,
        endTime: activity.endTime,
        activityOrder: activity.activityOrder,
      })),
    };
  }

  // --------------------------------------------------
  // APPLY ITINERARY TEMPLATE TO PACKAGE
  // --------------------------------------------------

  async applyItineraryTemplate(
    packageId: string,
    templateId: string,
  ): Promise<ApplyItineraryTemplateResult> {
    return this.database.db.transaction(async (tx) => {
      const [packageRecord] = await tx
        .select()
        .from(packages)
        .where(eq(packages.id, packageId))
        .limit(1);

      if (!packageRecord) {
        return null;
      }

      const [template] = await tx
        .select()
        .from(itineraryTemplates)
        .where(
          and(
            eq(itineraryTemplates.id, templateId),
            eq(itineraryTemplates.status, 'ACTIVE'),
          ),
        )
        .limit(1);

      if (!template) {
        return null;
      }

      const templateDays = await tx
        .select()
        .from(itineraryTemplateDays)
        .where(eq(itineraryTemplateDays.templateId, templateId))
        .orderBy(itineraryTemplateDays.dayNumber);

      if (templateDays.length === 0) {
        return { empty: true };
      }

      if (templateDays.length !== packageRecord.totalDays) {
        return {
          durationMismatch: {
            packageDays: packageRecord.totalDays,
            templateDays: templateDays.length,
          },
        };
      }

      const hasSequentialDays = templateDays.every(
        (day, index) => day.dayNumber === index + 1,
      );

      if (!hasSequentialDays) {
        return { invalidTemplateDays: true };
      }

      const assignments: PackageDayAssignment[] = [];

      for (const templateDay of templateDays) {
        const snapshot = await this.findActiveItinerarySnapshot(
          tx,
          templateDay.itineraryId,
        );

        if (!snapshot) {
          return {
            invalidItineraryId: templateDay.itineraryId,
          };
        }

        assignments.push({
          packageId,
          dayNumber: templateDay.dayNumber,
          itineraryId: templateDay.itineraryId,
          itinerarySnapshot: snapshot,
        });
      }

      await tx.delete(packageDays).where(eq(packageDays.packageId, packageId));

      await tx.insert(packageDays).values(assignments);

      return {
        success: true,
        days: assignments,
      };
    });
  }

  // --------------------------------------------------
  // ASSIGN INDIVIDUAL DAY ITINERARIES
  // --------------------------------------------------

  async assignItineraryDays(
    packageId: string,
    assignments: {
      dayNumber: number;
      itineraryId: string;
    }[],
  ): Promise<AssignItineraryDaysResult> {
    return this.database.db.transaction(async (tx) => {
      const [packageRecord] = await tx
        .select()
        .from(packages)
        .where(eq(packages.id, packageId))
        .limit(1);

      if (!packageRecord) {
        return null;
      }

      const expectedDays = Array.from(
        { length: packageRecord.totalDays },
        (_, index) => index + 1,
      );

      const receivedDays = assignments.map(
        (assignment) => assignment.dayNumber,
      );

      if (
        assignments.length !== packageRecord.totalDays ||
        new Set(receivedDays).size !== receivedDays.length ||
        !expectedDays.every((day) => receivedDays.includes(day))
      ) {
        return { invalidDayAssignments: true };
      }

      const packageDaysData: PackageDayAssignment[] = [];

      for (const assignment of assignments) {
        const snapshot = await this.findActiveItinerarySnapshot(
          tx,
          assignment.itineraryId,
        );

        if (!snapshot) {
          return {
            invalidItineraryId: assignment.itineraryId,
          };
        }

        packageDaysData.push({
          packageId,
          dayNumber: assignment.dayNumber,
          itineraryId: assignment.itineraryId,
          itinerarySnapshot: snapshot,
        });
      }

      await tx.delete(packageDays).where(eq(packageDays.packageId, packageId));

      await tx.insert(packageDays).values(packageDaysData);

      return {
        success: true,
        days: packageDaysData,
      };
    });
  }

  // --------------------------------------------------
  // REPLACE PACKAGE TRANSFERS
  // --------------------------------------------------

  async replaceTransfers(
    packageId: string,
    transfers: {
      dayNumber: number;
      vehicleTypeId: string;
      pickupLocation: string;
      dropLocation: string;
      description?: string;
      displayOrder?: number;
    }[],
  ): Promise<ReplaceTransfersResult> {
    return this.database.db.transaction(async (tx) => {
      const [packageRecord] = await tx
        .select()
        .from(packages)
        .where(eq(packages.id, packageId))
        .limit(1);

      if (!packageRecord) {
        return null;
      }

      const invalidTransfer = transfers.find(
        (transfer) =>
          transfer.dayNumber < 1 ||
          transfer.dayNumber > packageRecord.totalDays,
      );

      if (invalidTransfer) {
        return {
          invalidDayNumber: invalidTransfer.dayNumber,
        };
      }

      await tx
        .delete(packageTransfers)
        .where(eq(packageTransfers.packageId, packageId));

      if (transfers.length > 0) {
        await tx.insert(packageTransfers).values(
          transfers.map((transfer, index) => ({
            packageId,
            dayNumber: transfer.dayNumber,
            vehicleTypeId: transfer.vehicleTypeId,
            pickupLocation: transfer.pickupLocation,
            dropLocation: transfer.dropLocation,
            description: transfer.description,
            displayOrder: transfer.displayOrder ?? index + 1,
          })),
        );
      }

      return {
        success: true,
        transfers,
      };
    });
  }

  // --------------------------------------------------
  // COPY PACKAGE
  // --------------------------------------------------

  async copy(id: string, title: string) {
    return this.database.db.transaction(async (tx) => {
      const [source] = await tx
        .select()
        .from(packages)
        .where(eq(packages.id, id))
        .limit(1);

      if (!source) {
        return null;
      }

      const [destinations, days, transfers, passengerRooms, hotelAssignments] =
        await Promise.all([
          tx
            .select()
            .from(packageDestinations)
            .where(eq(packageDestinations.packageId, id))
            .orderBy(packageDestinations.displayOrder),

          tx.select().from(packageDays).where(eq(packageDays.packageId, id)),

          tx
            .select()
            .from(packageTransfers)
            .where(eq(packageTransfers.packageId, id)),

          tx
            .select()
            .from(packagePassengerRooms)
            .where(eq(packagePassengerRooms.packageId, id)),

          tx
            .select()
            .from(packageHotels)
            .where(eq(packageHotels.packageId, id)),
        ]);

      const [copied] = await tx
        .insert(packages)
        .values({
          title,
          description: source.description,
          countryId: source.countryId,
          travelDate: source.travelDate,
          priceLabel: source.priceLabel,
          price: source.price,
          serviceType: source.serviceType,
          totalDays: source.totalDays,
          totalNights: source.totalNights,
          status: 'INACTIVE',
        })
        .returning();

      const destinationIdMap = new Map<string, string>();

      for (const destination of destinations) {
        const [newDestination] = await tx
          .insert(packageDestinations)
          .values({
            packageId: copied.id,
            destinationName: destination.destinationName,
            placeId: destination.placeId,
            checkInDate: destination.checkInDate,
            checkOutDate: destination.checkOutDate,
            nights: destination.nights,
            displayOrder: destination.displayOrder,
          })
          .returning({ id: packageDestinations.id });

        destinationIdMap.set(destination.id, newDestination.id);
      }

      const copiedHotelRows = hotelAssignments.flatMap((hotel) => {
        const newDestinationId = destinationIdMap.get(
          hotel.packageDestinationId,
        );

        if (!newDestinationId) {
          return [];
        }

        return [
          {
            packageId: copied.id,
            packageDestinationId: newDestinationId,
            hotelId: hotel.hotelId,
          },
        ];
      });

      if (copiedHotelRows.length > 0) {
        await tx.insert(packageHotels).values(copiedHotelRows);
      }

      if (passengerRooms.length > 0) {
        await tx.insert(packagePassengerRooms).values(
          passengerRooms.map((room) => ({
            packageId: copied.id,
            roomNumber: room.roomNumber,
            adults: room.adults,
            children: room.children,
          })),
        );
      }

      if (days.length > 0) {
        await tx.insert(packageDays).values(
          days.map((day) => ({
            packageId: copied.id,
            dayNumber: day.dayNumber,
            itineraryId: day.itineraryId,
            itinerarySnapshot: day.itinerarySnapshot,
          })),
        );
      }

      if (transfers.length > 0) {
        await tx.insert(packageTransfers).values(
          transfers.map((transfer) => ({
            packageId: copied.id,
            dayNumber: transfer.dayNumber,
            vehicleTypeId: transfer.vehicleTypeId,
            pickupLocation: transfer.pickupLocation,
            dropLocation: transfer.dropLocation,
            description: transfer.description,
            displayOrder: transfer.displayOrder,
          })),
        );
      }

      return copied;
    });
  }
}
