CREATE TYPE "public"."vehicle_ac_type" AS ENUM('AC', 'NON_AC');--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"vehicle_number" varchar(20) NOT NULL,
	"vehicle_type_id" uuid NOT NULL,
	"seating_capacity" integer NOT NULL,
	"ac_type" "vehicle_ac_type" NOT NULL,
	"model_make" varchar(150) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"operator_name" varchar(200) NOT NULL,
	"contact_person" varchar(150),
	"phone" varchar(20),
	"email" varchar(150),
	"gst_number" varchar(15),
	"city" varchar(150) NOT NULL,
	"state_id" uuid NOT NULL,
	"rate_per_km" numeric(10, 2),
	"rate_per_day" numeric(10, 2),
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_vehicle_type_id_vehicle_types_id_fk" FOREIGN KEY ("vehicle_type_id") REFERENCES "public"."vehicle_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_state_id_state_id_fk" FOREIGN KEY ("state_id") REFERENCES "public"."state"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "vehicles_vehicle_number_unique" ON "vehicles" USING btree (upper("vehicle_number"));--> statement-breakpoint
CREATE INDEX "vehicles_vehicle_type_id_idx" ON "vehicles" USING btree ("vehicle_type_id");--> statement-breakpoint
CREATE INDEX "vehicles_state_id_idx" ON "vehicles" USING btree ("state_id");--> statement-breakpoint
CREATE INDEX "vehicles_is_active_idx" ON "vehicles" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "vehicles_city_idx" ON "vehicles" USING btree ("city");--> statement-breakpoint
CREATE INDEX "vehicles_operator_name_idx" ON "vehicles" USING btree ("operator_name");