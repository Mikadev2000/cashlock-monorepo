ALTER TABLE app.categories
    ADD COLUMN exclude_from_analytics BOOLEAN NOT NULL DEFAULT false;
