-- New tables required by Android models

CREATE TABLE subcategories (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name        VARCHAR(100) NOT NULL,
    icon        VARCHAR(50),
    is_default  BOOLEAN NOT NULL DEFAULT false,
    is_archived BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE brands (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id),
    name        VARCHAR(100) NOT NULL,
    logo        VARCHAR(255),
    color       VARCHAR(7),
    is_default  BOOLEAN NOT NULL DEFAULT false,
    is_archived BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE locations (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
    name        VARCHAR(100) NOT NULL,
    address     VARCHAR(255),
    latitude    DOUBLE PRECISION,
    longitude   DOUBLE PRECISION,
    is_default  BOOLEAN NOT NULL DEFAULT false
);

-- categories: add is_archived
ALTER TABLE categories ADD COLUMN is_archived BOOLEAN NOT NULL DEFAULT false;

-- cards: rename network -> type, add color/value/is_archived
ALTER TABLE cards RENAME COLUMN network TO type;
ALTER TABLE cards ADD COLUMN color       VARCHAR(7);
ALTER TABLE cards ADD COLUMN value       DECIMAL(12,2) NOT NULL DEFAULT 0;
ALTER TABLE cards ADD COLUMN is_archived BOOLEAN NOT NULL DEFAULT false;

-- transactions: rename note -> description, add new columns
ALTER TABLE transactions RENAME COLUMN note TO description;
ALTER TABLE transactions ADD COLUMN type           VARCHAR(20);
ALTER TABLE transactions ADD COLUMN subcategory_id UUID REFERENCES subcategories(id);
ALTER TABLE transactions ADD COLUMN to_card_id     UUID REFERENCES cards(id);
ALTER TABLE transactions ADD COLUMN brand_id       UUID REFERENCES brands(id);
ALTER TABLE transactions ADD COLUMN location_id    UUID REFERENCES locations(id);
ALTER TABLE transactions ADD COLUMN currency       VARCHAR(3) NOT NULL DEFAULT 'GBP';

CREATE INDEX idx_subcategory_category ON subcategories(category_id);
CREATE INDEX idx_brand_category        ON brands(category_id);
CREATE INDEX idx_txn_brand             ON transactions(user_id, brand_id);
CREATE INDEX idx_txn_location          ON transactions(user_id, location_id);
