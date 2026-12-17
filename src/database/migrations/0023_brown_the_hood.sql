CREATE TYPE "public"."package_status" AS ENUM('ACTIVE', 'INACTIVE');--> statement-breakpoint
ALTER TABLE "packages" RENAME COLUMN "is_active" TO "status";--> statement-breakpoint
DROP INDEX "packages_is_active_idx";--> statement-breakpoint
CREATE INDEX "packages_status_idx" ON "packages" USING btree ("status");