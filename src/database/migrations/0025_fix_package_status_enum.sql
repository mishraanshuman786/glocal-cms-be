-- Custom SQL migration file, put your code below! --
DROP INDEX IF EXISTS public.packages_status_idx;--> statement-breakpoint

ALTER TABLE public.packages
ALTER COLUMN status DROP DEFAULT;--> statement-breakpoint

ALTER TABLE public.packages
ALTER COLUMN status TYPE public.package_status
USING (
    CASE
        WHEN status = TRUE
            THEN 'ACTIVE'::public.package_status
        ELSE 'INACTIVE'::public.package_status
    END
);--> statement-breakpoint

ALTER TABLE public.packages
ALTER COLUMN status
SET DEFAULT 'ACTIVE'::public.package_status;--> statement-breakpoint

CREATE INDEX packages_status_idx
ON public.packages USING btree (status);