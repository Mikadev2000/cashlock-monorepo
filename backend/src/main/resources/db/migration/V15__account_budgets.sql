CREATE TABLE app.account_budgets (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID          NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
    account_id  UUID          NOT NULL REFERENCES app.accounts(id) ON DELETE CASCADE,
    amount      DECIMAL(12,2) NOT NULL CHECK (amount > 0),
    budget_type VARCHAR(20)   NOT NULL,
    period      VARCHAR(10)   NOT NULL DEFAULT 'MONTHLY',
    start_date  DATE          NOT NULL,
    created_at  TIMESTAMPTZ            DEFAULT NOW(),
    updated_at  TIMESTAMPTZ            DEFAULT NOW(),
    CONSTRAINT uq_account_budget UNIQUE (user_id, account_id)
);
