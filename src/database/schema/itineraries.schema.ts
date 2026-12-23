
import {
  pgEnum,
  pgTable,
  uuid,
  varchar,
  timestamp,
  integer,
  text,
  time,
  index,
  uniqueIndex,

} from "drizzle-orm/pg-core";
import { check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users } from "./users.schema";
import { countries } from "./countries.schema";
import { places } from "./places.schema";

export const itineraryStatusEnum = pgEnum("itinerary_status", [
  "ACTIVE",
  "INACTIVE",
]);

export const itineraries = pgTable(
  "itineraries",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    title: varchar("title", { length: 200 }).notNull(),

    description: text("description"),

    status: itineraryStatusEnum("status")
      .notNull()
      .default("ACTIVE"),
    countryId: uuid("country_id")
  .notNull()
  .references(() => countries.id, {
    onDelete: "restrict",
  }),
  createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),

    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    index("itineraries_status_idx").on(table.status),
    index("itineraries_created_at_idx").on(table.createdAt),
  ],
);


export const itineraryActivities = pgTable(
  "itinerary_activities",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    itineraryId: uuid("itinerary_id")
      .notNull()
      .references(() => itineraries.id, {
        onDelete: "cascade",
      }),

    title: varchar("title", { length: 500 }).notNull(),

    description: text("description"),

    startTime: time("start_time"),

    endTime: time("end_time"),

    activityOrder: integer("activity_order").notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    index("itinerary_activities_itinerary_id_idx").on(
      table.itineraryId,
    ),

    uniqueIndex("itinerary_activities_order_unique_idx").on(
      table.itineraryId,
      table.activityOrder,
    ),
      check(
  "itinerary_activities_order_check",
  sql`${table.activityOrder} >= 1`,
),
  ],
);

export const itineraryTemplates = pgTable(
  "itinerary_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    title: varchar("title", { length: 200 }).notNull(),

    description: text("description"),

    status: itineraryStatusEnum("status")
      .notNull()
      .default("ACTIVE"),

    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),

    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    index("itinerary_templates_status_idx").on(table.status),
    index("itinerary_templates_created_at_idx").on(table.createdAt),
  ],
);

export const itineraryTemplateDays = pgTable(
  "itinerary_template_days",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    templateId: uuid("template_id")
      .notNull()
      .references(() => itineraryTemplates.id, {
        onDelete: "cascade",
      }),

    itineraryId: uuid("itinerary_id")
      .notNull()
      .references(() => itineraries.id, {
        onDelete: "restrict",
      }),

    dayNumber: integer("day_number").notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    index("itinerary_template_days_template_id_idx").on(
      table.templateId,
    ),

    index("itinerary_template_days_itinerary_id_idx").on(
      table.itineraryId,
    ),

    uniqueIndex("itinerary_template_days_number_unique_idx").on(
      table.templateId,
      table.dayNumber,
    ),
    check(
  "itinerary_template_days_number_check",
  sql`${table.dayNumber} >= 1`,
),
  ],
);


export const itineraryPlaces = pgTable(
  "itinerary_places",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    itineraryId: uuid("itinerary_id")
      .notNull()
      .references(() => itineraries.id, {
        onDelete: "cascade",
      }),

    placeId: uuid("place_id")
      .notNull()
      .references(() => places.id, {
        onDelete: "restrict",
      }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    index("itinerary_places_itinerary_id_idx").on(
      table.itineraryId,
    ),

    index("itinerary_places_place_id_idx").on(
      table.placeId,
    ),

    uniqueIndex("itinerary_places_unique_idx").on(
      table.itineraryId,
      table.placeId,
    ),
  ],
);