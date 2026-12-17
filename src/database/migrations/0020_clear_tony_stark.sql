CREATE TABLE "itinerary_template_days" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_id" uuid NOT NULL,
	"itinerary_id" uuid NOT NULL,
	"day_number" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "itinerary_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	"status" "itinerary_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "itinerary_days" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "itinerary_days" CASCADE;--> statement-breakpoint
ALTER TABLE "itinerary_activites" RENAME TO "itinerary_activities";--> statement-breakpoint
ALTER TABLE "itineraries" RENAME COLUMN "upsated_at" TO "updated_at";--> statement-breakpoint
ALTER TABLE "itinerary_activities" RENAME COLUMN "day_id" TO "itinerary_id";--> statement-breakpoint

--> statement-breakpoint
DROP INDEX "itinerary_activities_day_id_idx";--> statement-breakpoint
ALTER TABLE "itineraries" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "itinerary_activities" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "itinerary_activities" ADD COLUMN "start_time" time;--> statement-breakpoint
ALTER TABLE "itinerary_activities" ADD COLUMN "end_time" time;--> statement-breakpoint
ALTER TABLE "itinerary_activities" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "itinerary_template_days" ADD CONSTRAINT "itinerary_template_days_template_id_itinerary_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."itinerary_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itinerary_template_days" ADD CONSTRAINT "itinerary_template_days_itinerary_id_itineraries_id_fk" FOREIGN KEY ("itinerary_id") REFERENCES "public"."itineraries"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itinerary_templates" ADD CONSTRAINT "itinerary_templates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itinerary_templates" ADD CONSTRAINT "itinerary_templates_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "itinerary_template_days_template_id_idx" ON "itinerary_template_days" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "itinerary_template_days_itinerary_id_idx" ON "itinerary_template_days" USING btree ("itinerary_id");--> statement-breakpoint
CREATE UNIQUE INDEX "itinerary_template_days_number_unique_idx" ON "itinerary_template_days" USING btree ("template_id","day_number");--> statement-breakpoint
CREATE INDEX "itinerary_templates_status_idx" ON "itinerary_templates" USING btree ("status");--> statement-breakpoint
CREATE INDEX "itinerary_templates_created_at_idx" ON "itinerary_templates" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "itinerary_activities" ADD CONSTRAINT "itinerary_activities_itinerary_id_itineraries_id_fk" FOREIGN KEY ("itinerary_id") REFERENCES "public"."itineraries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "itinerary_activities_itinerary_id_idx" ON "itinerary_activities" USING btree ("itinerary_id");--> statement-breakpoint
CREATE UNIQUE INDEX "itinerary_activities_order_unique_idx" ON "itinerary_activities" USING btree ("itinerary_id","activity_order");