-- Per-user preferences. month_start_day sets the day each budgeting period starts on
-- (e.g. 15 = 15 Nov – 14 Dec). Days past the end of a shorter month fall on its last day.
CREATE TABLE app.user_settings (
    user_id         UUID        PRIMARY KEY REFERENCES app.users(id) ON DELETE CASCADE,
    month_start_day SMALLINT    NOT NULL DEFAULT 1 CHECK (month_start_day BETWEEN 1 AND 31),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE app.user_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY backend_all ON app.user_settings FOR ALL TO cashlock_app USING (true) WITH CHECK (true);
