CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE categories (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID REFERENCES users(id),
    name       VARCHAR(100) NOT NULL,
    icon       VARCHAR(50),
    colour     VARCHAR(7),     -- hex e.g. #FF5733
    is_default BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE cards (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id),
    name       VARCHAR(100) NOT NULL,
    last_four  VARCHAR(4),
    network    VARCHAR(20),    -- visa, mastercard, amex
    is_default BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE transactions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id),
    amount      DECIMAL(12,2) NOT NULL,
    category_id UUID REFERENCES categories(id),
    card_id     UUID REFERENCES cards(id),
    date        DATE NOT NULL,
    note        TEXT,
    client_uuid UUID UNIQUE,   -- idempotency key from Android
    synced_at   TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_txn_user_date ON transactions(user_id, date DESC);
CREATE INDEX idx_txn_user_cat  ON transactions(user_id, category_id);
