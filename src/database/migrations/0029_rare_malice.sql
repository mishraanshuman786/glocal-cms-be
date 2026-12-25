CREATE TYPE "public"."quotation_terms_status" AS ENUM('ACTIVE', 'INACTIVE');--> statement-breakpoint
CREATE TABLE "quotation_terms_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"content" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quotation_terms_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(150) NOT NULL,
	"description" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"status" "quotation_terms_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quotation_terms_sections" ADD CONSTRAINT "quotation_terms_sections_template_id_quotation_terms_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."quotation_terms_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quotation_terms_sections_template_id_idx" ON "quotation_terms_sections" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "quotation_terms_sections_order_idx" ON "quotation_terms_sections" USING btree ("template_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "quotation_terms_templates_name_unique" ON "quotation_terms_templates" USING btree (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "quotation_terms_templates_default_unique" ON "quotation_terms_templates" USING btree ("is_default") WHERE "quotation_terms_templates"."is_default" = true;--> statement-breakpoint
CREATE INDEX "quotation_terms_templates_status_idx" ON "quotation_terms_templates" USING btree ("status");