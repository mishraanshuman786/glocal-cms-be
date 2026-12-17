
-- Ensure package status uses the package_status enum.

DO $$
DECLARE
    column_type text;
BEGIN
    SELECT udt_name
    INTO column_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'packages'
      AND column_name = 'status';

    IF column_type = 'bool' THEN
        ALTER TABLE public.packages
        ALTER COLUMN status DROP DEFAULT;

        ALTER TABLE public.packages
        ALTER COLUMN status TYPE public.package_status
        USING (
            CASE
                WHEN status = TRUE
                    THEN 'ACTIVE'::public.package_status
                ELSE 'INACTIVE'::public.package_status
            END
        );

        ALTER TABLE public.packages
        ALTER COLUMN status
        SET DEFAULT 'ACTIVE'::public.package_status;
    END IF;
END $$;

DROP INDEX IF EXISTS public.packages_status_idx;

CREATE INDEX packages_status_idx
ON public.packages USING btree (status);
