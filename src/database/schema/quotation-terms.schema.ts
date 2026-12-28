
import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

export const quotationTermsStatusEnum = pgEnum(
  "quotation_terms_status",
  ["ACTIVE", "INACTIVE"],
);

export const quotationTermsTemplates = pgTable(
  "quotation_terms_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    name: varchar("name", { length: 150 }).notNull(),

    description: text("description"),

    // Complete Quill document stored as HTML.
    content: text("content").notNull(),

    isDefault: boolean("is_default")
      .notNull()
      .default(false),

    status: quotationTermsStatusEnum("status")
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
  (table) => [
    uniqueIndex("quotation_terms_templates_name_unique").on(
      sql`lower(${table.name})`,
    ),

    uniqueIndex("quotation_terms_templates_default_unique")
      .on(table.isDefault)
      .where(sql`${table.isDefault} = true`),

    index("quotation_terms_templates_status_idx").on(
      table.status,
    ),
  ],
);
