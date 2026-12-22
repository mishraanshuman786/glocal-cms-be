
import {
  pgEnum,
  pgTable,
  uuid,
  varchar,
  boolean,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";
import { countries } from "./countries.schema";

export const placeTypeEnum = pgEnum("place_type", [
  "CITY",
  "REGION",
  "ISLAND",
  "AREA",
  "TOWN",
  "OTHER",
]);

export const placeStatusEnum = pgEnum("place_status", [
  "ACTIVE",
  "INACTIVE",
]);

export const places = pgTable(
  "places",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    countryId: uuid("country_id")
      .notNull()
      .references(() => countries.id, {
        onDelete: "restrict",
      }),

    name: varchar("name", { length: 150 }).notNull(),

    type: placeTypeEnum("type").notNull().default("CITY"),

    status: placeStatusEnum("status")
  .notNull()
  .default("ACTIVE"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("places_country_name_unique").on(
      table.countryId,
      sql`lower(${table.name})`,
    ),

    index("places_country_id_idx").on(table.countryId),

    index("places_type_idx").on(table.type),

    index("places_status_idx").on(table.status),
  ],
);
