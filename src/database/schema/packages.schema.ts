import {
  pgTable,
  uuid,
  varchar,
  numeric,
  boolean,
  jsonb,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';

export interface PackageRoute {
  startPoint: string;
  endPoint: string;
  totalDay: number;
  totalNight: number;
}

export type PackagePriceLabel =
  'PER_PERSON' | 'PER_COUPLE' | 'PER_FAMILY' | 'PER_GROUP';

export const packages = pgTable(
  'packages',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    // Package-level fields: stored once
    title: varchar('title', { length: 150 }).notNull(),

    priceLabel: varchar('price_label', {
      length: 30,
    })
      .$type<PackagePriceLabel>()
      .notNull(),

    price: numeric('price', {
      precision: 12,
      scale: 2,
      mode: 'number',
    }).notNull(),

    // Multiple route rows stored in one JSONB array
    routeDetails: jsonb('route_details').$type<PackageRoute[]>().notNull(),

    isActive: boolean('is_active').notNull().default(true),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp('updated_at', {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    titleIdx: index('packages_title_idx').on(table.title),
    statusIdx: index('packages_is_active_idx').on(table.isActive),
  }),
);
