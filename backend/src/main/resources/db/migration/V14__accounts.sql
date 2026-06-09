CREATE TABLE app.accounts (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID          NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
    name             VARCHAR(100)  NOT NULL,
    type             VARCHAR(30)   NOT NULL,
    institution      VARCHAR(100),
    initial_balance  DECIMAL(12,2) NOT NULL DEFAULT 0,
    currency         VARCHAR(3)    NOT NULL DEFAULT 'GBP',
    is_default       BOOLEAN       NOT NULL DEFAULT false,
    is_archived      BOOLEAN       NOT NULL DEFAULT false,
    created_at       TIMESTAMPTZ            DEFAULT NOW(),
    updated_at       TIMESTAMPTZ            DEFAULT NOW()
);

ALTER TABLE app.cards
    ADD COLUMN account_id UUID REFERENCES app.accounts(id);

ALTER TABLE app.transactions
    ADD COLUMN account_id    UUID REFERENCES app.accounts(id),
    ADD COLUMN to_account_id UUID REFERENCES app.accounts(id);
