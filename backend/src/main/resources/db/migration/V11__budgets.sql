CREATE TABLE app.budgets (
    id           UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID          NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
    category_id  UUID          NOT NULL REFERENCES app.categories(id) ON DELETE CASCADE,
    amount       DECIMAL(12,2) NOT NULL CHECK (amount > 0),
    rollover     BOOLEAN       NOT NULL DEFAULT true,
    rollover_cap DECIMAL(12,2) NULL CHECK (rollover_cap IS NULL OR rollover_cap >= 0),
    start_date   DATE          NOT NULL,
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CONSTRAINT uq_budget_user_category UNIQUE (user_id, category_id)
);

CREATE INDEX idx_budgets_user_id     ON app.budgets(user_id);
CREATE INDEX idx_budgets_category_id ON app.budgets(category_id);
