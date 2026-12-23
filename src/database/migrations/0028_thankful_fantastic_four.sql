CREATE TABLE "itinerary_places" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"itinerary_id" uuid NOT NULL,
	"place_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "itineraries" ADD COLUMN "country_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "itinerary_places" ADD CONSTRAINT "itinerary_places_itinerary_id_itineraries_id_fk" FOREIGN KEY ("itinerary_id") REFERENCES "public"."itineraries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itinerary_places" ADD CONSTRAINT "itinerary_places_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "itinerary_places_itinerary_id_idx" ON "itinerary_places" USING btree ("itinerary_id");--> statement-breakpoint
CREATE INDEX "itinerary_places_place_id_idx" ON "itinerary_places" USING btree ("place_id");--> statement-breakpoint
CREATE UNIQUE INDEX "itinerary_places_unique_idx" ON "itinerary_places" USING btree ("itinerary_id","place_id");--> statement-breakpoint
ALTER TABLE "itineraries" ADD CONSTRAINT "itineraries_country_id_countries_id_fk" FOREIGN KEY ("country_id") REFERENCES "public"."countries"("id") ON DELETE restrict ON UPDATE no action;