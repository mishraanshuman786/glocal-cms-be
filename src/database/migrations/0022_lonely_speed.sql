CREATE TYPE "public"."package_service_type" AS ENUM('COMPLETE_PACKAGE', 'LAND_ONLY');--> statement-breakpoint
CREATE TABLE "package_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"day_number" integer NOT NULL,
	"itinerary_id" uuid NOT NULL,
	"itinerary_snapshot" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "package_days_number_check" CHECK ("package_days"."day_number" >= 1)
);
--> statement-breakpoint
CREATE TABLE "package_destinations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"destination_name" varchar(150) NOT NULL,
	"nights" integer DEFAULT 0 NOT NULL,
	"display_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "package_destinations_nights_check" CHECK ("package_destinations"."nights" >= 0)
);
--> statement-breakpoint
CREATE TABLE "package_transfers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"day_number" integer NOT NULL,
	"vehicle_type_id" uuid NOT NULL,
	"pickup_location" varchar(200) NOT NULL,
	"drop_location" varchar(200) NOT NULL,
	"description" text,
	"display_order" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "package_transfers_day_number_check" CHECK ("package_transfers"."day_number" >= 1)
);
--> statement-breakpoint
ALTER TABLE "packages" ALTER COLUMN "route_details" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "service_type" "package_service_type" DEFAULT 'COMPLETE_PACKAGE' NOT NULL;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "total_days" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "total_nights" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "package_days" ADD CONSTRAINT "package_days_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_days" ADD CONSTRAINT "package_days_itinerary_id_itineraries_id_fk" FOREIGN KEY ("itinerary_id") REFERENCES "public"."itineraries"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_destinations" ADD CONSTRAINT "package_destinations_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_transfers" ADD CONSTRAINT "package_transfers_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_transfers" ADD CONSTRAINT "package_transfers_vehicle_type_id_vehicle_types_id_fk" FOREIGN KEY ("vehicle_type_id") REFERENCES "public"."vehicle_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "package_days_package_id_idx" ON "package_days" USING btree ("package_id");--> statement-breakpoint
CREATE INDEX "package_days_itinerary_id_idx" ON "package_days" USING btree ("itinerary_id");--> statement-breakpoint
CREATE UNIQUE INDEX "package_days_number_unique_idx" ON "package_days" USING btree ("package_id","day_number");--> statement-breakpoint
CREATE INDEX "package_destinations_package_id_idx" ON "package_destinations" USING btree ("package_id");--> statement-breakpoint
CREATE UNIQUE INDEX "package_destinations_order_unique_idx" ON "package_destinations" USING btree ("package_id","display_order");--> statement-breakpoint
CREATE INDEX "package_transfers_package_id_idx" ON "package_transfers" USING btree ("package_id");--> statement-breakpoint
CREATE INDEX "package_transfers_day_number_idx" ON "package_transfers" USING btree ("package_id","day_number");--> statement-breakpoint
CREATE UNIQUE INDEX "package_transfers_day_order_unique_idx" ON "package_transfers" USING btree ("package_id","day_number","display_order");