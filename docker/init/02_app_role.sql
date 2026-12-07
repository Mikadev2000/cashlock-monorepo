-- Local-only runtime role for the Spring backend (least privilege).
-- Flyway (V18__least_privilege_and_rls.sql) grants it data access to the app
-- schema; this script only creates it with a login so it works out of the box.
-- On Supabase, run the equivalent ALTER ROLE by hand (see SECURITY.md).
-- Runs on a fresh volume only: `docker compose down -v` to re-run.
CREATE ROLE cashlock_app WITH LOGIN PASSWORD 'localdev_app';  -- Never use this in prod
