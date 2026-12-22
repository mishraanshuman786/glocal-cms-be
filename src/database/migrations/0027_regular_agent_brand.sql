CREATE TYPE "public"."country_status" AS ENUM('ACTIVE', 'INACTIVE');
--> statement-breakpoint

CREATE TYPE "public"."place_status" AS ENUM('ACTIVE', 'INACTIVE');
--> statement-breakpoint

ALTER TABLE "countries"
ADD COLUMN "status" "country_status" DEFAULT 'ACTIVE' NOT NULL;
--> statement-breakpoint

ALTER TABLE "places"
ADD COLUMN "status" "place_status" DEFAULT 'ACTIVE' NOT NULL;
--> statement-breakpoint

UPDATE "countries"
SET "status" = CASE
  WHEN "is_active" = true THEN 'ACTIVE'::"country_status"
  ELSE 'INACTIVE'::"country_status"
END;
--> statement-breakpoint

UPDATE "places"
SET "status" = CASE
  WHEN "is_active" = true THEN 'ACTIVE'::"place_status"
  ELSE 'INACTIVE'::"place_status"
END;
--> statement-breakpoint

DROP INDEX "countries_is_active_idx";
--> statement-breakpoint

DROP INDEX "places_is_active_idx";
--> statement-breakpoint

CREATE INDEX "countries_status_idx"
ON "countries" USING btree ("status");
--> statement-breakpoint

CREATE INDEX "places_status_idx"
ON "places" USING btree ("status");
--> statement-breakpoint

ALTER TABLE "countries" DROP COLUMN "is_active";
--> statement-breakpoint

ALTER TABLE "places" DROP COLUMN "is_active";