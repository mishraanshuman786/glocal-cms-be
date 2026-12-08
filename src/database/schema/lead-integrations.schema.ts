import {
  pgEnum,
  pgTable,
  uuid,
  varchar,
  text,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

import { enquirySources } from './enquiry-sources.schema';

export const leadIntegrationProviderEnum = pgEnum('lead_integration_provider', [
  'FACEBOOK',
  'GOOGLE_ADS',
  'WEBSITE',
]);

export const leadIntegrationStatusEnum = pgEnum('lead_integration_status', [
  'PENDING',
  'ACTIVE',
  'INACTIVE',
  'ERROR',
]);

export const leadIntegrations = pgTable(
  'lead_integrations',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    provider: leadIntegrationProviderEnum('provider').notNull(),

    name: varchar('name', { length: 150 }).notNull(),

    externalAccountId: varchar('external_account_id', {
      length: 150,
    }),

    externalAccountName: varchar('external_account_name', {
      length: 200,
    }),

    enquirySourceId: uuid('enquiry_source_id')
      .notNull()
      .references(() => enquirySources.id, {
        onDelete: 'restrict',
      }),

    status: leadIntegrationStatusEnum('status').notNull().default('PENDING'),

    settings: jsonb('settings')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),

    encryptedCredentials: text('encrypted_credentials'),

    lastSyncedAt: timestamp('last_synced_at', {
      withTimezone: true,
    }),

    lastError: varchar('last_error', { length: 2000 }),
    tokenExpiresAt: timestamp('token_expires_at', {
      withTimezone: true,
    }),
    tokenLastValidatedAt: timestamp('token_last_validated_at', {
      withTimezone: true,
    }),
    tokenType: varchar('token_type', { length: 30 }),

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
  (table) => [
    index('lead_integrations_provider_idx').on(table.provider),

    index('lead_integrations_status_idx').on(table.status),

    index('lead_integrations_enquiry_source_id_idx').on(table.enquirySourceId),

    uniqueIndex('lead_integrations_provider_account_unique').on(
      table.provider,
      table.externalAccountId,
    ),
  ],
);
