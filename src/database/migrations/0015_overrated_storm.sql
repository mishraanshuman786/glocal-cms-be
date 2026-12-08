DROP INDEX "enquiries_source_id_idx";--> statement-breakpoint
DROP INDEX "enquiries_type_id_idx";--> statement-breakpoint
DROP INDEX "enquiries_category_id_idx";--> statement-breakpoint
DROP INDEX "enquiries_state_id_idx";--> statement-breakpoint
DROP INDEX "enquiries_district_id_idx";--> statement-breakpoint
DROP INDEX "enquiries_integration_id_idx";--> statement-breakpoint
ALTER TABLE "enquiries" ALTER COLUMN "enquiry_number" SET DATA TYPE varchar(40);--> statement-breakpoint
CREATE INDEX "enquiries_source_idx" ON "enquiries" USING btree ("enquiry_source_id");--> statement-breakpoint
CREATE INDEX "enquiries_type_idx" ON "enquiries" USING btree ("enquiry_type_id");--> statement-breakpoint
CREATE INDEX "enquiries_category_idx" ON "enquiries" USING btree ("enquiry_category_id");--> statement-breakpoint
CREATE INDEX "enquiries_state_idx" ON "enquiries" USING btree ("state_id");--> statement-breakpoint
CREATE INDEX "enquiries_district_idx" ON "enquiries" USING btree ("district_id");--> statement-breakpoint
CREATE INDEX "enquiries_integration_idx" ON "enquiries" USING btree ("integration_id");