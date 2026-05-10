ALTER TABLE app.budgets ALTER COLUMN category_id DROP NOT NULL;
ALTER TABLE app.budgets ADD COLUMN subcategory_id UUID REFERENCES app.subcategories(id) ON DELETE CASCADE;
ALTER TABLE app.budgets DROP CONSTRAINT uq_budget_user_category;
ALTER TABLE app.budgets ADD CONSTRAINT chk_budget_target
    CHECK (num_nonnulls(category_id, subcategory_id) = 1);
CREATE UNIQUE INDEX uq_budget_user_category
    ON app.budgets(user_id, category_id) WHERE category_id IS NOT NULL;
CREATE UNIQUE INDEX uq_budget_user_subcategory
    ON app.budgets(user_id, subcategory_id) WHERE subcategory_id IS NOT NULL;
CREATE INDEX idx_budgets_subcategory_id ON app.budgets(subcategory_id);
