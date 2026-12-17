
import {
  BadRequestException,
  Injectable,
} from "@nestjs/common";

import {
  and,
  count,
  desc,
  eq,
  ilike,
} from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";

import {
  packages,
  packageDestinations,
  packageDays,
  packageTransfers,
  itineraries,
  itineraryActivities,
  itineraryTemplates,
  itineraryTemplateDays,
} from "../../database/schema";

import type {
  CreatePackageDto,
  GetPackagesDto,
  UpdatePackageDto,
  PackageStatus,
} from "../dto/package.dto";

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
  constructor(
    private readonly database: DatabaseService,
  ) {}

  // --------------------------------------------------
  // CREATE PACKAGE
  // --------------------------------------------------

  async create(payload: CreatePackageDto) {
    return this.database.db.transaction(async (tx) => {
      const totalNights = payload.destinations.reduce(
        (sum, destination) => sum + destination.nights,
        0,
      );

      const [created] = await tx
        .insert(packages)
        .values({
          title: payload.title,
          description: payload.description,
          priceLabel: payload.priceLabel,
          price: payload.price,
          serviceType: payload.serviceType ?? "COMPLETE_PACKAGE",
          totalDays: totalNights + 1,
          totalNights,
          routeDetails: payload.routeDetails ?? null,
          status: payload.status ?? "ACTIVE",
        })
        .returning();

      await tx.insert(packageDestinations).values(
        payload.destinations.map((destination, index) => ({
          packageId: created.id,
          destinationName: destination.destinationName,
          nights: destination.nights,
          displayOrder: destination.displayOrder ?? index + 1,
        })),
      );

      return created;
    });
  }

  // --------------------------------------------------
  // GET ALL PACKAGES
  // --------------------------------------------------

  async findAll(query: GetPackagesDto) {
    const {
      search,
      status,
      page = 1,
      limit = 10,
    } = query;

    const conditions = [];

    if (search) {
      conditions.push(
        ilike(packages.title, `%${search}%`),
      );
    }

    if (status) {
      conditions.push(
        eq(packages.status, status),
      );
    }

    const whereCondition =
      conditions.length > 0
        ? and(...conditions)
        : undefined;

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
        .select({
          total: count(),
        })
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

    const [
      destinations,
      days,
      transfers,
    ] = await Promise.all([
      this.database.db
        .select()
        .from(packageDestinations)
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
        .orderBy(
          packageTransfers.dayNumber,
          packageTransfers.displayOrder,
        ),
    ]);

    return {
      ...packageRecord,
      destinations,
      days,
      transfers,
    };
  }

  // --------------------------------------------------
  // UPDATE PACKAGE
  // --------------------------------------------------

  async update(
    id: string,
    payload: UpdatePackageDto,
  ) {
    return this.database.db.transaction(async (tx) => {
      const { destinations, ...packagePayload } = payload;

      const [existingPackage] = await tx
        .select()
        .from(packages)
        .where(eq(packages.id, id))
        .limit(1);

      if (!existingPackage) {
        return null;
      }

      let updatedPackage = existingPackage;

      if (destinations) {
        const totalNights = destinations.reduce(
          (sum, destination) => sum + destination.nights,
          0,
        );

        const newTotalDays = totalNights + 1;

        // Do not silently invalidate assigned days or transfers.
        if (newTotalDays !== existingPackage.totalDays) {
          const [existingDay] = await tx
            .select({
              id: packageDays.id,
            })
            .from(packageDays)
            .where(eq(packageDays.packageId, id))
            .limit(1);

          const [existingTransfer] = await tx
            .select({
              id: packageTransfers.id,
            })
            .from(packageTransfers)
            .where(eq(packageTransfers.packageId, id))
            .limit(1);

          if (existingDay || existingTransfer) {
            throw new BadRequestException(
              "Package duration cannot be changed after itineraries or transfers have been assigned. Update those assignments first.",
            );
          }
        }

        await tx
          .delete(packageDestinations)
          .where(eq(packageDestinations.packageId, id));

        if (destinations.length > 0) {
          await tx.insert(packageDestinations).values(
            destinations.map((destination, index) => ({
              packageId: id,
              destinationName: destination.destinationName,
              nights: destination.nights,
              displayOrder:
                destination.displayOrder ?? index + 1,
            })),
          );
        }

        const [result] = await tx
          .update(packages)
          .set({
            ...packagePayload,
            totalNights,
            totalDays: newTotalDays,
            updatedAt: new Date(),
          })
          .where(eq(packages.id, id))
          .returning();

        updatedPackage = result ?? existingPackage;

        return updatedPackage;
      }

      if (Object.keys(packagePayload).length > 0) {
        const [result] = await tx
          .update(packages)
          .set({
            ...packagePayload,
            updatedAt: new Date(),
          })
          .where(eq(packages.id, id))
          .returning();

        updatedPackage = result ?? existingPackage;
      }

      return updatedPackage;
    });
  }

  // --------------------------------------------------
  // UPDATE PACKAGE STATUS
  // --------------------------------------------------

  async updateStatus(
    id: string,
    status: PackageStatus,
  ) {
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
    tx: Parameters<
      Parameters<typeof this.database.db.transaction>[0]
    >[0],
    itineraryId: string,
  ): Promise<ItinerarySnapshot | null> {
    const [itinerary] = await tx
      .select()
      .from(itineraries)
      .where(
        and(
          eq(itineraries.id, itineraryId),
          eq(itineraries.status, "ACTIVE"),
        ),
      )
      .limit(1);

    if (!itinerary) {
      return null;
    }

    const activities = await tx
      .select()
      .from(itineraryActivities)
      .where(
        eq(itineraryActivities.itineraryId, itineraryId),
      )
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
            eq(itineraryTemplates.status, "ACTIVE"),
          ),
        )
        .limit(1);

      if (!template) {
        return null;
      }

      const templateDays = await tx
        .select()
        .from(itineraryTemplateDays)
        .where(
          eq(itineraryTemplateDays.templateId, templateId),
        )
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
        const snapshot =
          await this.findActiveItinerarySnapshot(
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

      await tx
        .delete(packageDays)
        .where(eq(packageDays.packageId, packageId));

      await tx
        .insert(packageDays)
        .values(assignments);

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
        !expectedDays.every((day) =>
          receivedDays.includes(day),
        )
      ) {
        return { invalidDayAssignments: true };
      }

      const packageDaysData: PackageDayAssignment[] = [];

      for (const assignment of assignments) {
        const snapshot =
          await this.findActiveItinerarySnapshot(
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

      await tx
        .delete(packageDays)
        .where(eq(packageDays.packageId, packageId));

      await tx
        .insert(packageDays)
        .values(packageDaysData);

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
            displayOrder:
              transfer.displayOrder ?? index + 1,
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

  async copy(
    id: string,
    title: string,
  ) {
    return this.database.db.transaction(async (tx) => {
      const [source] = await tx
        .select()
        .from(packages)
        .where(eq(packages.id, id))
        .limit(1);

      if (!source) {
        return null;
      }

      const [copied] = await tx
        .insert(packages)
        .values({
          title,
          description: source.description,
          priceLabel: source.priceLabel,
          price: source.price,
          serviceType: source.serviceType,
          totalDays: source.totalDays,
          totalNights: source.totalNights,
          routeDetails: source.routeDetails,
          status: "INACTIVE",
        })
        .returning();

      const [
        destinations,
        days,
        transfers,
      ] = await Promise.all([
        tx
          .select()
          .from(packageDestinations)
          .where(eq(packageDestinations.packageId, id)),

        tx
          .select()
          .from(packageDays)
          .where(eq(packageDays.packageId, id)),

        tx
          .select()
          .from(packageTransfers)
          .where(eq(packageTransfers.packageId, id)),
      ]);

      if (destinations.length > 0) {
        await tx.insert(packageDestinations).values(
          destinations.map((destination) => ({
            packageId: copied.id,
            destinationName: destination.destinationName,
            nights: destination.nights,
            displayOrder: destination.displayOrder,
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
