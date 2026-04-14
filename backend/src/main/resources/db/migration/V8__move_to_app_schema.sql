-- Move all application tables out of public into a private app schema.
-- Supabase's Data API (PostgREST) only exposes public by default, so this
-- removes automatic REST endpoint exposure even if the Data API is left on.

CREATE SCHEMA IF NOT EXISTS app;

ALTER TABLE public.users        SET SCHEMA app;
ALTER TABLE public.categories   SET SCHEMA app;
ALTER TABLE public.subcategories SET SCHEMA app;
ALTER TABLE public.cards        SET SCHEMA app;
ALTER TABLE public.transactions SET SCHEMA app;
ALTER TABLE public.brands       SET SCHEMA app;
ALTER TABLE public.locations    SET SCHEMA app;
ALTER TABLE public.audit_log    SET SCHEMA app;

-- ─── audit trigger ───────────────────────────────────────────────────────────
-- The trigger itself follows app.transactions when the table is moved, but the
-- function body still uses unqualified names — update them to explicit app.*.

CREATE OR REPLACE FUNCTION public.audit_transaction()
RETURNS TRIGGER AS $$
DECLARE
  affected_row app.transactions%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    affected_row := OLD;
  ELSE
    affected_row := NEW;
  END IF;

  INSERT INTO app.audit_log (user_id, entity_type, entity_id, action, payload)
  VALUES (
    affected_row.user_id,
    'TRANSACTION',
    affected_row.id,
    TG_OP,
    row_to_json(affected_row)::text
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- ─── Supabase user-sync trigger ──────────────────────────────────────────────
-- Fires on auth.users INSERT; must now write into app.* tables.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  cat_map     JSONB := '{}';
  def_cat     RECORD;
  new_cat_id  UUID;
  def_sub     RECORD;
  def_brand   RECORD;
BEGIN
  INSERT INTO app.users (id, email, created_at)
  VALUES (NEW.id, NEW.email, NEW.created_at)
  ON CONFLICT (id) DO NOTHING;

  FOR def_cat IN
    SELECT * FROM app.categories WHERE user_id IS NULL AND is_default = true
  LOOP
    new_cat_id := gen_random_uuid();
    INSERT INTO app.categories (id, user_id, name, icon, color, is_default)
    VALUES (new_cat_id, NEW.id, def_cat.name, def_cat.icon, def_cat.color, false);
    cat_map := cat_map || jsonb_build_object(def_cat.id::text, new_cat_id::text);
  END LOOP;

  FOR def_sub IN
    SELECT * FROM app.subcategories WHERE user_id IS NULL AND is_default = true
  LOOP
    INSERT INTO app.subcategories (id, user_id, category_id, name, is_default)
    VALUES (
      gen_random_uuid(), NEW.id,
      (cat_map->>(def_sub.category_id::text))::uuid,
      def_sub.name, false
    );
  END LOOP;

  FOR def_brand IN
    SELECT * FROM app.brands WHERE user_id IS NULL AND is_default = true
  LOOP
    INSERT INTO app.brands (id, user_id, category_id, name, color, is_default)
    VALUES (
      gen_random_uuid(), NEW.id,
      (cat_map->>(def_brand.category_id::text))::uuid,
      def_brand.name, def_brand.color, false
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
