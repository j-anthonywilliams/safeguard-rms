CREATE TABLE IF NOT EXISTS public.platform_customer_databases (
  customer_id text PRIMARY KEY REFERENCES public.platform_customers(id),
  database_name text NOT NULL UNIQUE,
  database_role text NOT NULL UNIQUE,
  status text NOT NULL CHECK (status IN ('provisioning','ready','failed')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
