-- Database-level defence in depth (see SECURITY.md).
--
-- 1. The Spring backend connects as `cashlock_app`, a role that can read and
--    write rows but cannot change the schema. Flyway keeps using the owner role.
-- 2. Supabase's API roles (anon, authenticated) get no access to `app` at all.
-- 3. Row Level Security is on for every table, so any role without a policy
--    sees zero rows, even if the schema were exposed by mistake.
-- 4. The audit log is append-only for the backend.
--
-- The role is created here without a password (NOLOGIN), so no secret is
-- committed. Enabling login is a one-off step outside Flyway:
--   ALTER ROLE cashlock_app WITH LOGIN PASSWORD '<secret>';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'cashlock_app') THEN
    CREATE ROLE cashlock_app NOLOGIN;
  END IF;
END $$;

-- ─── lock the schema down ────────────────────────────────────────────────────
REVOKE ALL ON SCHEMA app FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA app FROM PUBLIC;

DO $$
DECLARE
  api_role TEXT;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON SCHEMA app FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA app FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA app FROM %I', api_role);
    END IF;
  END LOOP;
END $$;

-- ─── backend role: data access only ──────────────────────────────────────────
GRANT USAGE ON SCHEMA app TO cashlock_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA app TO cashlock_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA app TO cashlock_app;

-- Tables created later by the migration role get the same grants.
ALTER DEFAULT PRIVILEGES IN SCHEMA app
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO cashlock_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA app
  GRANT USAGE, SELECT ON SEQUENCES TO cashlock_app;

-- Audit history cannot be rewritten or erased by the application.
-- (ON DELETE CASCADE from app.users still works: referential actions run as the
-- table owner.)
REVOKE UPDATE, DELETE ON app.audit_log FROM cashlock_app;

-- ─── row level security ──────────────────────────────────────────────────────
-- Enabled on every table with no policy for API roles = deny all.
-- The backend role gets an explicit policy; it enforces per-user isolation in
-- the service layer from the verified JWT subject.
DO $$
DECLARE
  t RECORD;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'app' LOOP
    EXECUTE format('ALTER TABLE app.%I ENABLE ROW LEVEL SECURITY', t.tablename);

    IF t.tablename = 'audit_log' THEN
      EXECUTE 'CREATE POLICY backend_read ON app.audit_log FOR SELECT TO cashlock_app USING (true)';
      EXECUTE 'CREATE POLICY backend_append ON app.audit_log FOR INSERT TO cashlock_app WITH CHECK (true)';
    ELSE
      EXECUTE format(
        'CREATE POLICY backend_all ON app.%I FOR ALL TO cashlock_app USING (true) WITH CHECK (true)',
        t.tablename
      );
    END IF;
  END LOOP;
END $$;

-- ─── right to erasure ────────────────────────────────────────────────────────
-- Every other user-owned table already cascades. The audit log did not, so it
-- blocked account deletion and would have kept a user's history forever.
ALTER TABLE app.audit_log DROP CONSTRAINT audit_log_user_id_fkey;
ALTER TABLE app.audit_log
  ADD CONSTRAINT audit_log_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES app.users(id) ON DELETE CASCADE;
