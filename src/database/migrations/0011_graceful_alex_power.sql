CREATE TABLE "hotels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"hotel_name" varchar(200) NOT NULL,
	"address" text NOT NULL,
	"state_id" uuid NOT NULL,
	"city" varchar(150) NOT NULL,
	"pincode" varchar(10),
	"is_active" boolean DEFAULT true NOT NULL,
	"contact_person" varchar(150),
	"phone" varchar(20),
	"email" varchar(150),
	"website" varchar(255),
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hotels" ADD CONSTRAINT "hotels_state_id_state_id_fk" FOREIGN KEY ("state_id") REFERENCES "public"."state"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hotels_state_id_idx" ON "hotels" USING btree ("state_id");--> statement-breakpoint
CREATE INDEX "hotels_city_idx" ON "hotels" USING btree ("city");--> statement-breakpoint
CREATE INDEX "hotels_is_active_idx" ON "hotels" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "hotels_name_idx" ON "hotels" USING btree (lower("hotel_name"));--> statement-breakpoint
CREATE INDEX "hotels_created_at_idx" ON "hotels" USING btree ("created_at");