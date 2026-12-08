-- Platform-only OIDC client registry. Run on Postgres-Platform before enabling SSO.
CREATE TABLE IF NOT EXISTS public.platform_customer_oidc_clients (
  customer_id text PRIMARY KEY REFERENCES public.platform_customers(id) ON DELETE RESTRICT,
  client_id text NOT NULL UNIQUE,
  encrypted_client_secret text NOT NULL,
  redirect_uri text NOT NULL,
  issuer_url text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled','revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
