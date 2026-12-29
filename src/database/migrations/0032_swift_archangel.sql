ALTER TABLE "enquiries" DROP CONSTRAINT "enquiries_country_id_countries_id_fk";
--> statement-breakpoint
ALTER TABLE "enquiries" DROP CONSTRAINT "enquiries_place_id_places_id_fk";
--> statement-breakpoint
DROP INDEX "enquiries_country_id_idx";--> statement-breakpoint
DROP INDEX "enquiries_place_id_idx";--> statement-breakpoint
ALTER TABLE "enquiries" ADD COLUMN "interested_country" varchar(255);--> statement-breakpoint
ALTER TABLE "enquiries" ADD COLUMN "interested_place" varchar(255);--> statement-breakpoint
CREATE INDEX "enquiries_interested_country_idx" ON "enquiries" USING btree ("interested_country");--> statement-breakpoint
CREATE INDEX "enquiries_interested_place_idx" ON "enquiries" USING btree ("interested_place");--> statement-breakpoint
ALTER TABLE "enquiries" DROP COLUMN "country_id";--> statement-breakpoint
ALTER TABLE "enquiries" DROP COLUMN "place_id";