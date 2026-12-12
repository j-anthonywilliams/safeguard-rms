BEGIN;
CREATE TABLE IF NOT EXISTS platform_disabled_users (user_id text PRIMARY KEY REFERENCES "user"(id), disabled_at timestamptz NOT NULL DEFAULT now(), deleted boolean NOT NULL DEFAULT false);
CREATE TABLE IF NOT EXISTS platform_global_user_audit (id text PRIMARY KEY, actor_id text NOT NULL, target_id text NOT NULL, action text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
COMMIT;
