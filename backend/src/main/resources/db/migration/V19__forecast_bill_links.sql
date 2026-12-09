-- A forecast bill can point at one category, subcategory or brand (or none, for a custom name).
-- The link drives the bill's icon and the "last matching transaction" check.
ALTER TABLE app.forecast_bills
    ADD COLUMN category_id    UUID REFERENCES app.categories(id)    ON DELETE SET NULL,
    ADD COLUMN subcategory_id UUID REFERENCES app.subcategories(id) ON DELETE SET NULL,
    ADD COLUMN brand_id       UUID REFERENCES app.brands(id)        ON DELETE SET NULL,
    ADD CONSTRAINT ck_forecast_bill_one_link
        CHECK (num_nonnulls(category_id, subcategory_id, brand_id) <= 1);

-- transactions has indexes on (user_id, category_id) and (user_id, brand_id) but not subcategory;
-- the bill-activity lookup groups by it.
CREATE INDEX idx_txn_user_subcat ON app.transactions(user_id, subcategory_id);
