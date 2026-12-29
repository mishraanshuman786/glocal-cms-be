ALTER TABLE "enquiries" DROP CONSTRAINT "enquiries_enquiry_type_id_enquiry_types_id_fk";
--> statement-breakpoint
ALTER TABLE "enquiries" DROP CONSTRAINT "enquiries_enquiry_category_id_enquiry_categories_id_fk";
--> statement-breakpoint
DROP INDEX "enquiries_type_idx";--> statement-breakpoint
DROP INDEX "enquiries_category_idx";--> statement-breakpoint
ALTER TABLE "enquiries" DROP COLUMN "enquiry_type_id";--> statement-breakpoint
ALTER TABLE "enquiries" DROP COLUMN "enquiry_category_id";