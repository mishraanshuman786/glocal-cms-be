
-- Remove redundant indexes if they exist
DROP INDEX IF EXISTS "package_days_package_id_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "package_destinations_package_id_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "package_transfers_package_id_idx";--> statement-breakpoint

-- Reconcile package destination constraints
ALTER TABLE "package_destinations"
DROP CONSTRAINT IF EXISTS "package_destinations_order_check";--> statement-breakpoint

ALTER TABLE "package_destinations"
ADD CONSTRAINT "package_destinations_order_check"
CHECK ("display_order" >= 1);--> statement-breakpoint

-- Reconcile package transfer constraints
ALTER TABLE "package_transfers"
DROP CONSTRAINT IF EXISTS "package_transfers_display_order_check";--> statement-breakpoint

ALTER TABLE "package_transfers"
ADD CONSTRAINT "package_transfers_display_order_check"
CHECK ("display_order" >= 1);--> statement-breakpoint

-- Reconcile package duration constraints
ALTER TABLE "packages"
DROP CONSTRAINT IF EXISTS "packages_total_days_check";--> statement-breakpoint

ALTER TABLE "packages"
ADD CONSTRAINT "packages_total_days_check"
CHECK ("total_days" >= 1);--> statement-breakpoint

ALTER TABLE "packages"
DROP CONSTRAINT IF EXISTS "packages_total_nights_check";--> statement-breakpoint

ALTER TABLE "packages"
ADD CONSTRAINT "packages_total_nights_check"
CHECK ("total_nights" >= 0);--> statement-breakpoint

-- Convert boolean status to package_status enum
DROP INDEX IF EXISTS "packages_status_idx";--> statement-breakpoint

ALTER TABLE "packages"
ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint

ALTER TABLE "packages"
ALTER COLUMN "status" TYPE "public"."package_status"
USING (
  CASE
    WHEN "status" = TRUE
      THEN 'ACTIVE'::"public"."package_status"
    ELSE 'INACTIVE'::"public"."package_status"
  END
);--> statement-breakpoint

ALTER TABLE "packages"
ALTER COLUMN "status"
SET DEFAULT 'ACTIVE'::"public"."package_status";--> statement-breakpoint

CREATE INDEX "packages_status_idx"
ON "packages" USING btree ("status");
