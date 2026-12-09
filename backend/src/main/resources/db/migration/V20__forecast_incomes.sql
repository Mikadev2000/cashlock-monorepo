-- Extra named income streams on top of the base and additional income figures.
CREATE TABLE app.forecast_incomes (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    forecast_id UUID          NOT NULL REFERENCES app.forecasts(id) ON DELETE CASCADE,
    name        VARCHAR(100)  NOT NULL DEFAULT '',
    amount      DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
    position    INT           NOT NULL,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_forecast_incomes_forecast ON app.forecast_incomes(forecast_id, position);

ALTER TABLE app.forecast_incomes ENABLE ROW LEVEL SECURITY;
CREATE POLICY backend_all ON app.forecast_incomes FOR ALL TO cashlock_app USING (true) WITH CHECK (true);
