CREATE TABLE "packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(150) NOT NULL,
	"price_label" varchar(30) NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"route_details" jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "packages_title_idx" ON "packages" USING btree ("title");--> statement-breakpoint
CREATE INDEX "packages_is_active_idx" ON "packages" USING btree ("is_active");