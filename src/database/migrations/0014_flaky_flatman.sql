CREATE TYPE "public"."lead_integration_provider" AS ENUM('FACEBOOK', 'GOOGLE_ADS', 'WEBSITE');--> statement-breakpoint
CREATE TYPE "public"."lead_integration_status" AS ENUM('PENDING', 'ACTIVE', 'INACTIVE', 'ERROR');--> statement-breakpoint
CREATE TYPE "public"."enquiry_status" AS ENUM('PENDING', 'QUALIFIED', 'DISQUALIFIED', 'WIN', 'LOST');--> statement-breakpoint
CREATE TABLE "lead_integrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" "lead_integration_provider" NOT NULL,
	"name" varchar(150) NOT NULL,
	"external_account_id" varchar(150),
	"external_account_name" varchar(200),
	"enquiry_source_id" uuid NOT NULL,
	"status" "lead_integration_status" DEFAULT 'PENDING' NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"encrypted_credentials" text,
	"last_synced_at" timestamp with time zone,
	"last_error" varchar(2000),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enquiry_number" varchar(30) NOT NULL,
	"client_name" varchar(200) NOT NULL,
	"company_name" varchar(200),
	"mobile" varchar(30),
	"alternate_mobile" varchar(30),
	"email" varchar(255),
	"state_id" uuid,
	"district_id" uuid,
	"city" varchar(150),
	"pincode" varchar(20),
	"address" text,
	"enquiry_type_id" uuid,
	"enquiry_category_id" uuid,
	"enquiry_source_id" uuid NOT NULL,
	"source_provider" "lead_integration_provider",
	"integration_id" uuid,
	"external_lead_id" varchar(150),
	"external_form_id" varchar(150),
	"external_campaign_id" varchar(150),
	"external_ad_id" varchar(150),
	"custom_fields" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"raw_payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" "enquiry_status" DEFAULT 'PENDING' NOT NULL,
	"captured_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enquiries_enquiry_number_unique" UNIQUE("enquiry_number")
);
--> statement-breakpoint
ALTER TABLE "lead_integrations" ADD CONSTRAINT "lead_integrations_enquiry_source_id_enquiry_sources_id_fk" FOREIGN KEY ("enquiry_source_id") REFERENCES "public"."enquiry_sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_state_id_state_id_fk" FOREIGN KEY ("state_id") REFERENCES "public"."state"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_district_id_districts_id_fk" FOREIGN KEY ("district_id") REFERENCES "public"."districts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_enquiry_type_id_enquiry_types_id_fk" FOREIGN KEY ("enquiry_type_id") REFERENCES "public"."enquiry_types"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_enquiry_category_id_enquiry_categories_id_fk" FOREIGN KEY ("enquiry_category_id") REFERENCES "public"."enquiry_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_enquiry_source_id_enquiry_sources_id_fk" FOREIGN KEY ("enquiry_source_id") REFERENCES "public"."enquiry_sources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_integration_id_lead_integrations_id_fk" FOREIGN KEY ("integration_id") REFERENCES "public"."lead_integrations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lead_integrations_provider_idx" ON "lead_integrations" USING btree ("provider");--> statement-breakpoint
CREATE INDEX "lead_integrations_status_idx" ON "lead_integrations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "lead_integrations_enquiry_source_id_idx" ON "lead_integrations" USING btree ("enquiry_source_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lead_integrations_provider_account_unique" ON "lead_integrations" USING btree ("provider","external_account_id");--> statement-breakpoint
CREATE INDEX "enquiries_mobile_idx" ON "enquiries" USING btree ("mobile");--> statement-breakpoint
CREATE INDEX "enquiries_email_idx" ON "enquiries" USING btree ("email");--> statement-breakpoint
CREATE INDEX "enquiries_status_idx" ON "enquiries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "enquiries_source_id_idx" ON "enquiries" USING btree ("enquiry_source_id");--> statement-breakpoint
CREATE INDEX "enquiries_type_id_idx" ON "enquiries" USING btree ("enquiry_type_id");--> statement-breakpoint
CREATE INDEX "enquiries_category_id_idx" ON "enquiries" USING btree ("enquiry_category_id");--> statement-breakpoint
CREATE INDEX "enquiries_state_id_idx" ON "enquiries" USING btree ("state_id");--> statement-breakpoint
CREATE INDEX "enquiries_district_id_idx" ON "enquiries" USING btree ("district_id");--> statement-breakpoint
CREATE INDEX "enquiries_integration_id_idx" ON "enquiries" USING btree ("integration_id");--> statement-breakpoint
CREATE INDEX "enquiries_created_at_idx" ON "enquiries" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "enquiries_integration_external_lead_unique" ON "enquiries" USING btree ("integration_id","external_lead_id");