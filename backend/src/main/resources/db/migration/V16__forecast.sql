CREATE TABLE app.forecasts (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID          NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
    base_income       DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (base_income >= 0),
    additional_income DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (additional_income >= 0),
    created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_forecast_user UNIQUE (user_id)
);

CREATE TABLE app.forecast_bills (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    forecast_id UUID          NOT NULL REFERENCES app.forecasts(id) ON DELETE CASCADE,
    name        VARCHAR(100)  NOT NULL DEFAULT '',
    amount      DECIMAL(12,2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
    position    INT           NOT NULL,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_forecast_bills_forecast ON app.forecast_bills(forecast_id, position);
