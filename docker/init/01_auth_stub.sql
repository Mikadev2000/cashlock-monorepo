-- Stub for Supabase's auth schema so V3 migration runs locally.
-- On Supabase (live), this schema exists natively and this file is not used.
CREATE SCHEMA IF NOT EXISTS auth;

CREATE TABLE IF NOT EXISTS auth.users (
    id          UUID PRIMARY KEY,
    email       TEXT,
    created_at  TIMESTAMPTZ DEFAULT now()
);
