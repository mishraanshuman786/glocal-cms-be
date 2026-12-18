CREATE TABLE "package_hotels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"package_destination_id" uuid NOT NULL,
	"hotel_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "package_passenger_rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid NOT NULL,
	"room_number" integer NOT NULL,
	"adults" integer DEFAULT 1 NOT NULL,
	"children" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "package_passenger_rooms_room_number_check" CHECK ("package_passenger_rooms"."room_number" >= 1),
	CONSTRAINT "package_passenger_rooms_adults_check" CHECK ("package_passenger_rooms"."adults" >= 1),
	CONSTRAINT "package_passenger_rooms_children_check" CHECK ("package_passenger_rooms"."children" >= 0)
);
--> statement-breakpoint
ALTER TABLE "package_destinations" ADD COLUMN "place_id" uuid;--> statement-breakpoint
ALTER TABLE "package_destinations" ADD COLUMN "check_in_date" date;--> statement-breakpoint
ALTER TABLE "package_destinations" ADD COLUMN "check_out_date" date;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "country_id" uuid;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "travel_date" date;--> statement-breakpoint
ALTER TABLE "package_hotels" ADD CONSTRAINT "package_hotels_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_hotels" ADD CONSTRAINT "package_hotels_package_destination_id_package_destinations_id_fk" FOREIGN KEY ("package_destination_id") REFERENCES "public"."package_destinations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_hotels" ADD CONSTRAINT "package_hotels_hotel_id_hotels_id_fk" FOREIGN KEY ("hotel_id") REFERENCES "public"."hotels"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_passenger_rooms" ADD CONSTRAINT "package_passenger_rooms_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "package_hotels_destination_unique_idx" ON "package_hotels" USING btree ("package_destination_id");--> statement-breakpoint
CREATE INDEX "package_hotels_package_id_idx" ON "package_hotels" USING btree ("package_id");--> statement-breakpoint
CREATE INDEX "package_hotels_hotel_id_idx" ON "package_hotels" USING btree ("hotel_id");--> statement-breakpoint
CREATE UNIQUE INDEX "package_passenger_rooms_package_room_unique_idx" ON "package_passenger_rooms" USING btree ("package_id","room_number");--> statement-breakpoint
CREATE INDEX "package_passenger_rooms_package_id_idx" ON "package_passenger_rooms" USING btree ("package_id");--> statement-breakpoint
ALTER TABLE "package_destinations" ADD CONSTRAINT "package_destinations_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packages" ADD CONSTRAINT "packages_country_id_countries_id_fk" FOREIGN KEY ("country_id") REFERENCES "public"."countries"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "package_destinations_place_id_idx" ON "package_destinations" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX "packages_country_id_idx" ON "packages" USING btree ("country_id");--> statement-breakpoint
CREATE INDEX "packages_travel_date_idx" ON "packages" USING btree ("travel_date");--> statement-breakpoint
ALTER TABLE "package_destinations" ADD CONSTRAINT "package_destinations_dates_check" CHECK (
        (
          "package_destinations"."check_in_date" IS NULL
          AND "package_destinations"."check_out_date" IS NULL
        )
        OR
        (
          "package_destinations"."check_in_date" IS NOT NULL
          AND "package_destinations"."check_out_date" IS NOT NULL
          AND "package_destinations"."check_out_date" > "package_destinations"."check_in_date"
        )
      );