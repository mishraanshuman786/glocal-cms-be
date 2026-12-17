CREATE TABLE "google_ads_oauth_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"state_hash" varchar(64) NOT NULL,
	"user_id" uuid NOT NULL,
	"encrypted_data" text,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "google_ads_oauth_sessions_state_hash_idx" ON "google_ads_oauth_sessions" USING btree ("state_hash");--> statement-breakpoint
CREATE INDEX "google_ads_oauth_sessions_user_id_idx" ON "google_ads_oauth_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "google_ads_oauth_sessions_expires_at_idx" ON "google_ads_oauth_sessions" USING btree ("expires_at");