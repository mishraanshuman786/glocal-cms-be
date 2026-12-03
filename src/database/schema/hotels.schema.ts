import {
  pgTable,
  uuid,
  varchar,
  boolean,
  timestamp,
  text,
  index,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";
import { states } from "./states.schema";

export const hotels = pgTable(
  "hotels",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    hotelName: varchar("hotel_name", { length: 200 }).notNull(),

    address: text("address").notNull(),

    stateId: uuid("state_id")
      .notNull()
      .references(() => states.id, { onDelete: "restrict" }),

    city: varchar("city", { length: 150 }).notNull(),

    pincode: varchar("pincode", { length: 10 }),

    isActive: boolean("is_active").notNull().default(true),

    contactPerson: varchar("contact_person", { length: 150 }),

    phone: varchar("phone", { length: 20 }),

    email: varchar("email", { length: 150 }),

    website: varchar("website", { length: 255 }),

    notes: text("notes"),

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
  (table) => [
    index("hotels_state_id_idx").on(table.stateId),

    index("hotels_city_idx").on(table.city),

    index("hotels_is_active_idx").on(table.isActive),

    index("hotels_name_idx").on(
      sql`lower(${table.hotelName})`,
    ),

    index("hotels_created_at_idx").on(table.createdAt),
  ],
);