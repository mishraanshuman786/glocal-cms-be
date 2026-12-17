ALTER TABLE "hotels" DROP CONSTRAINT "hotels_state_id_state_id_fk";
--> statement-breakpoint
ALTER TABLE "vehicles" DROP CONSTRAINT "vehicles_state_id_state_id_fk";
--> statement-breakpoint
DROP INDEX "hotels_state_id_idx";--> statement-breakpoint
DROP INDEX "hotels_city_idx";--> statement-breakpoint
DROP INDEX "vehicles_state_id_idx";--> statement-breakpoint
DROP INDEX "vehicles_city_idx";--> statement-breakpoint
ALTER TABLE "hotels" ADD COLUMN "place_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "place_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "hotels" ADD CONSTRAINT "hotels_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hotels_place_id_idx" ON "hotels" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX "vehicles_place_id_idx" ON "vehicles" USING btree ("place_id");--> statement-breakpoint
ALTER TABLE "hotels" DROP COLUMN "state_id";--> statement-breakpoint
ALTER TABLE "hotels" DROP COLUMN "city";--> statement-breakpoint
ALTER TABLE "vehicles" DROP COLUMN "city";--> statement-breakpoint
ALTER TABLE "vehicles" DROP COLUMN "state_id";