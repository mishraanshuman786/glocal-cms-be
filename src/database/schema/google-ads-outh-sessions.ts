
import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const googleAdsOauthSessions = pgTable(
  "google_ads_oauth_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    stateHash: varchar("state_hash", { length: 64 })
      .notNull(),

    userId: uuid("user_id").notNull(),

    encryptedData: text("encrypted_data"),

    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }).notNull(),

    usedAt: timestamp("used_at", {
      withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("google_ads_oauth_sessions_state_hash_idx").on(
      table.stateHash,
    ),
    index("google_ads_oauth_sessions_user_id_idx").on(table.userId),
    index("google_ads_oauth_sessions_expires_at_idx").on(
      table.expiresAt,
    ),
  ],
);
