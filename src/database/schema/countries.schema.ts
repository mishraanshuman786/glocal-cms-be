
import {
  pgTable,
  uuid,
  varchar,
  boolean,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

export const countries = pgTable(
  "countries",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    name: varchar("name", { length: 150 }).notNull(),

    countryCode: varchar("country_code", { length: 2 }).notNull(),

    iso3Code: varchar("iso3_code", { length: 3 }),

    phoneCode: varchar("phone_code", { length: 10 }),

    isActive: boolean("is_active").notNull().default(true),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("countries_name_unique").on(
      sql`lower(${table.name})`,
    ),

    uniqueIndex("countries_code_unique").on(table.countryCode),

    index("countries_is_active_idx").on(table.isActive),
  ],
);
