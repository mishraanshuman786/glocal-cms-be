CREATE TYPE "public"."facebook_webhook_event_status" AS ENUM('RECEIVED', 'PROCESSING', 'PROCESSED', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."facebook_webhook_event_type" AS ENUM('LEADGEN', 'LEADGEN_UPDATE');--> statement-breakpoint
CREATE TABLE "facebook_webhook_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_id" varchar(100) NOT NULL,
	"form_id" varchar(100),
	"leadgen_id" varchar(100) NOT NULL,
	"event_type" "facebook_webhook_event_type" DEFAULT 'LEADGEN' NOT NULL,
	"status" "facebook_webhook_event_status" DEFAULT 'RECEIVED' NOT NULL,
	"payload" jsonb NOT NULL,
	"error_message" varchar(2000),
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "facebook_webhook_events_page_lead_type_unique" ON "facebook_webhook_events" USING btree ("page_id","leadgen_id","event_type");--> statement-breakpoint
CREATE INDEX "facebook_webhook_events_status_idx" ON "facebook_webhook_events" USING btree ("status");--> statement-breakpoint
CREATE INDEX "facebook_webhook_events_leadgen_id_idx" ON "facebook_webhook_events" USING btree ("leadgen_id");--> statement-breakpoint
CREATE INDEX "facebook_webhook_events_received_at_idx" ON "facebook_webhook_events" USING btree ("received_at");