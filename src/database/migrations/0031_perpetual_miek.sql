ALTER TABLE "enquiries" DROP CONSTRAINT "enquiries_state_id_state_id_fk";
--> statement-breakpoint
ALTER TABLE "enquiries" DROP CONSTRAINT "enquiries_district_id_districts_id_fk";
--> statement-breakpoint
DROP INDEX "enquiries_state_idx";--> statement-breakpoint
DROP INDEX "enquiries_district_idx";--> statement-breakpoint
ALTER TABLE "enquiries" ADD COLUMN "country_id" uuid;--> statement-breakpoint
ALTER TABLE "enquiries" ADD COLUMN "place_id" uuid;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_country_id_countries_id_fk" FOREIGN KEY ("country_id") REFERENCES "public"."countries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "enquiries_country_id_idx" ON "enquiries" USING btree ("country_id");--> statement-breakpoint
CREATE INDEX "enquiries_place_id_idx" ON "enquiries" USING btree ("place_id");--> statement-breakpoint
ALTER TABLE "enquiries" DROP COLUMN "state_id";--> statement-breakpoint
ALTER TABLE "enquiries" DROP COLUMN "district_id";