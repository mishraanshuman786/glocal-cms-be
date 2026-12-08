import {
  pgTable,
  uuid,
  varchar,
  text,
  jsonb,
  timestamp,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

export const facebookOauthSessions = pgTable(
  'facebook_oauth_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    stateHash: varchar('state_hash', { length: 64 })
      .notNull(),

    userId: uuid('user_id').notNull(),

    encryptedData: text('encrypted_data'),

    expiresAt: timestamp('expires_at', {
      withTimezone: true,
    }).notNull(),

    usedAt: timestamp('used_at', {
      withTimezone: true,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp('updated_at', {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => ({
    stateHashUnique: uniqueIndex(
      'facebook_oauth_sessions_state_hash_unique',
    ).on(table.stateHash),

    userIdIndex: index(
      'facebook_oauth_sessions_user_id_idx',
    ).on(table.userId),

    expiresAtIndex: index(
      'facebook_oauth_sessions_expires_at_idx',
    ).on(table.expiresAt),
  }),
);