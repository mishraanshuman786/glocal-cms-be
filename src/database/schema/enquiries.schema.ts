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
} from "drizzle-orm/pg-core";

import { enquiryTypes } from "./enquiry-types.schema";
import { enquiryCategories } from "./enquiry-categories.schema";
import { enquirySources } from "./enquiry-sources.schema";
import { states, districts } from "./states.schema";

import {
  leadIntegrations,
  leadIntegrationProviderEnum,
} from "./lead-integrations.schema";

export const enquiryStatusEnum = pgEnum("enquiry_status", [
  "PENDING",
  "QUALIFIED",
  "DISQUALIFIED",
  "WIN",
  "LOST",
]);

export const enquiries = pgTable(
  "enquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    enquiryNumber: varchar("enquiry_number", {
      length: 40,
    })
      .notNull()
      .unique(),

    clientName: varchar("client_name", {
      length: 200,
    }).notNull(),

    companyName: varchar("company_name", {
      length: 200,
    }),

    mobile: varchar("mobile", {
      length: 30,
    }),

    alternateMobile: varchar("alternate_mobile", {
      length: 30,
    }),

    email: varchar("email", {
      length: 255,
    }),

    stateId: uuid("state_id").references(() => states.id, {
      onDelete: "set null",
    }),

    districtId: uuid("district_id").references(() => districts.id, {
      onDelete: "set null",
    }),

    city: varchar("city", {
      length: 150,
    }),

    pincode: varchar("pincode", {
      length: 20,
    }),

    address: text("address"),

    enquiryTypeId: uuid("enquiry_type_id").references(
      () => enquiryTypes.id,
      {
        onDelete: "set null",
      },
    ),

    enquiryCategoryId: uuid("enquiry_category_id").references(
      () => enquiryCategories.id,
      {
        onDelete: "set null",
      },
    ),

    enquirySourceId: uuid("enquiry_source_id")
      .notNull()
      .references(() => enquirySources.id, {
        onDelete: "restrict",
      }),

    sourceProvider: leadIntegrationProviderEnum("source_provider"),

    integrationId: uuid("integration_id").references(
      () => leadIntegrations.id,
      {
        onDelete: "set null",
      },
    ),

    externalLeadId: varchar("external_lead_id", {
      length: 150,
    }),

    externalFormId: varchar("external_form_id", {
      length: 150,
    }),

    externalCampaignId: varchar("external_campaign_id", {
      length: 150,
    }),

    externalAdId: varchar("external_ad_id", {
      length: 150,
    }),

    customFields: jsonb("custom_fields")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),

    rawPayload: jsonb("raw_payload")
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),

    status: enquiryStatusEnum("status")
      .notNull()
      .default("PENDING"),

    capturedAt: timestamp("captured_at", {
      withTimezone: true,
    }),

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
    index("enquiries_mobile_idx").on(table.mobile),

    index("enquiries_email_idx").on(table.email),

    index("enquiries_status_idx").on(table.status),

    index("enquiries_source_idx").on(table.enquirySourceId),

    index("enquiries_type_idx").on(table.enquiryTypeId),

    index("enquiries_category_idx").on(table.enquiryCategoryId),

    index("enquiries_state_idx").on(table.stateId),

    index("enquiries_district_idx").on(table.districtId),

    index("enquiries_integration_idx").on(table.integrationId),

    index("enquiries_created_at_idx").on(table.createdAt),

    uniqueIndex("enquiries_integration_external_lead_unique").on(
      table.integrationId,
      table.externalLeadId,
    ),
  ],
);