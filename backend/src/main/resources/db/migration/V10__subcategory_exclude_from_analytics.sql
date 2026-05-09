ALTER TABLE app.subcategories
    ADD COLUMN exclude_from_analytics BOOLEAN NOT NULL DEFAULT false;
