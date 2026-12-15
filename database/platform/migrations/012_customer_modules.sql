BEGIN;
ALTER TABLE platform_customers ADD COLUMN IF NOT EXISTS resources_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE platform_customers ADD COLUMN IF NOT EXISTS personnel_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE platform_customers ALTER COLUMN resources_enabled SET DEFAULT false;
ALTER TABLE platform_customers ALTER COLUMN personnel_enabled SET DEFAULT false;
CREATE TABLE IF NOT EXISTS platform_customer_module_audit (
 id text PRIMARY KEY, customer_id text NOT NULL REFERENCES platform_customers(id), actor_id text NOT NULL,
 previous_settings jsonb NOT NULL, new_settings jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
COMMIT;
