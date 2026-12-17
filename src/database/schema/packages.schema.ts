
import {
  pgEnum,
  pgTable,
  uuid,
  varchar,
  numeric,
  jsonb,
  timestamp,
  integer,
  text,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { itineraries } from "./itineraries.schema";
import { vehicleTypes } from "./vehicle-types.schema";

export type PackagePriceLabel =
  | "PER_PERSON"
  | "PER_COUPLE"
  | "PER_FAMILY"
  | "PER_GROUP";

export const packageServiceTypeEnum = pgEnum(
  "package_service_type",
  ["COMPLETE_PACKAGE", "LAND_ONLY"],
);

export const packageStatusEnum = pgEnum("package_status", [
  "ACTIVE",
  "INACTIVE",
]);

export interface PackageRoute {
  startPoint: string;
  endPoint: string;
  totalDay: number;
  totalNight: number;
}

export interface PackageItineraryActivitySnapshot {
  id: string;
  title: string;
  description: string | null;
  startTime: string | null;
  endTime: string | null;
  activityOrder: number;
}

export interface PackageItinerarySnapshot {
  title: string;
  description: string | null;
  activities: PackageItineraryActivitySnapshot[];
}

export const packages = pgTable(
  "packages",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    title: varchar("title", { length: 150 }).notNull(),

    description: text("description"),

    priceLabel: varchar("price_label", { length: 30 })
      .$type<PackagePriceLabel>()
      .notNull(),

    price: numeric("price", {
      precision: 12,
      scale: 2,
      mode: "number",
    }).notNull(),

    serviceType: packageServiceTypeEnum("service_type")
      .notNull()
      .default("COMPLETE_PACKAGE"),

    totalDays: integer("total_days").notNull().default(1),

    totalNights: integer("total_nights").notNull().default(0),

    routeDetails: jsonb("route_details").$type<PackageRoute[]>(),

    status: packageStatusEnum("status")
      .notNull()
      .default("ACTIVE"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    titleIdx: index("packages_title_idx").on(table.title),

    statusIdx: index("packages_status_idx").on(table.status),

    daysCheck: check(
      "packages_total_days_check",
      sql`${table.totalDays} >= 1`,
    ),

    nightsCheck: check(
      "packages_total_nights_check",
      sql`${table.totalNights} >= 0`,
    ),
  }),
);

export const packageDestinations = pgTable(
  "package_destinations",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    packageId: uuid("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),

    destinationName: varchar("destination_name", {
      length: 150,
    }).notNull(),

    nights: integer("nights").notNull().default(0),

    displayOrder: integer("display_order").notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    orderUnique: uniqueIndex(
      "package_destinations_order_unique_idx",
    ).on(table.packageId, table.displayOrder),

    nightsCheck: check(
      "package_destinations_nights_check",
      sql`${table.nights} >= 0`,
    ),

    orderCheck: check(
      "package_destinations_order_check",
      sql`${table.displayOrder} >= 1`,
    ),
  }),
);

export const packageDays = pgTable(
  "package_days",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    packageId: uuid("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),

    dayNumber: integer("day_number").notNull(),

    itineraryId: uuid("itinerary_id")
      .notNull()
      .references(() => itineraries.id, { onDelete: "restrict" }),

    itinerarySnapshot: jsonb("itinerary_snapshot")
      .$type<PackageItinerarySnapshot>()
      .notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    itineraryIdx: index("package_days_itinerary_id_idx").on(
      table.itineraryId,
    ),

    dayUnique: uniqueIndex("package_days_number_unique_idx").on(
      table.packageId,
      table.dayNumber,
    ),

    dayCheck: check(
      "package_days_number_check",
      sql`${table.dayNumber} >= 1`,
    ),
  }),
);

export const packageTransfers = pgTable(
  "package_transfers",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    packageId: uuid("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),

    dayNumber: integer("day_number").notNull(),

    vehicleTypeId: uuid("vehicle_type_id")
      .notNull()
      .references(() => vehicleTypes.id, { onDelete: "restrict" }),

    pickupLocation: varchar("pickup_location", {
      length: 200,
    }).notNull(),

    dropLocation: varchar("drop_location", {
      length: 200,
    }).notNull(),

    description: text("description"),

    displayOrder: integer("display_order").notNull().default(1),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    dayIdx: index("package_transfers_day_number_idx").on(
      table.packageId,
      table.dayNumber,
    ),

    dayOrderUnique: uniqueIndex(
      "package_transfers_day_order_unique_idx",
    ).on(table.packageId, table.dayNumber, table.displayOrder),

    dayCheck: check(
      "package_transfers_day_number_check",
      sql`${table.dayNumber} >= 1`,
    ),

    orderCheck: check(
      "package_transfers_display_order_check",
      sql`${table.displayOrder} >= 1`,
    ),
  }),
);
