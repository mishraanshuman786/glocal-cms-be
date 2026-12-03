
import {
  pgEnum,
  pgTable,
  uuid,
  varchar,
  boolean,
  timestamp,
  integer,
  numeric,
  text,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";
import { states } from "./states.schema";
import { vehicleTypes } from "./vehicle-types.schema";

export const vehicleAcTypeEnum = pgEnum("vehicle_ac_type", [
  "AC",
  "NON_AC",
]);

export const vehicles = pgTable(
  "vehicles",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    vehicleNumber: varchar("vehicle_number", {
      length: 20,
    }).notNull(),

    vehicleTypeId: uuid("vehicle_type_id")
      .notNull()
      .references(() => vehicleTypes.id, {
        onDelete: "restrict",
      }),

    seatingCapacity: integer("seating_capacity").notNull(),

    acType: vehicleAcTypeEnum("ac_type").notNull(),

    modelMake: varchar("model_make", {
      length: 150,
    }).notNull(),

    isActive: boolean("is_active").notNull().default(true),

    operatorName: varchar("operator_name", {
      length: 200,
    }).notNull(),

    contactPerson: varchar("contact_person", {
      length: 150,
    }),

    phone: varchar("phone", {
      length: 20,
    }),

    email: varchar("email", {
      length: 150,
    }),

    gstNumber: varchar("gst_number", {
      length: 15,
    }),

    city: varchar("city", {
      length: 150,
    }).notNull(),

    stateId: uuid("state_id")
      .notNull()
      .references(() => states.id, {
        onDelete: "restrict",
      }),

    ratePerKm: numeric("rate_per_km", {
      precision: 10,
      scale: 2,
    }),

    ratePerDay: numeric("rate_per_day", {
      precision: 10,
      scale: 2,
    }),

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
    uniqueIndex("vehicles_vehicle_number_unique").on(
      sql`upper(${table.vehicleNumber})`,
    ),
    index("vehicles_vehicle_type_id_idx").on(table.vehicleTypeId),
    index("vehicles_state_id_idx").on(table.stateId),
    index("vehicles_is_active_idx").on(table.isActive),
    index("vehicles_city_idx").on(table.city),
    index("vehicles_operator_name_idx").on(table.operatorName),
  ],
);
