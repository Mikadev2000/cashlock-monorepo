-- Replace the new-user trigger to copy global defaults into each user's account.
-- Users own their copies and can freely edit/delete/rename them.
-- The global rows (user_id IS NULL) are a seed template only.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  cat_map     JSONB := '{}';
  def_cat     RECORD;
  new_cat_id  UUID;
  def_sub     RECORD;
  def_brand   RECORD;
BEGIN
  INSERT INTO public.users (id, email, created_at)
  VALUES (NEW.id, NEW.email, NEW.created_at)
  ON CONFLICT (id) DO NOTHING;

  FOR def_cat IN
    SELECT * FROM categories WHERE user_id IS NULL AND is_default = true
  LOOP
    new_cat_id := gen_random_uuid();
    INSERT INTO categories (id, user_id, name, icon, color, is_default)
    VALUES (new_cat_id, NEW.id, def_cat.name, def_cat.icon, def_cat.color, false);
    cat_map := cat_map || jsonb_build_object(def_cat.id::text, new_cat_id::text);
  END LOOP;

  FOR def_sub IN
    SELECT * FROM subcategories WHERE user_id IS NULL AND is_default = true
  LOOP
    INSERT INTO subcategories (id, user_id, category_id, name, is_default)
    VALUES (
      gen_random_uuid(), NEW.id,
      (cat_map->>(def_sub.category_id::text))::uuid,
      def_sub.name, false
    );
  END LOOP;

  FOR def_brand IN
    SELECT * FROM brands WHERE user_id IS NULL AND is_default = true
  LOOP
    INSERT INTO brands (id, user_id, category_id, name, color, is_default)
    VALUES (
      gen_random_uuid(), NEW.id,
      (cat_map->>(def_brand.category_id::text))::uuid,
      def_brand.name, def_brand.color, false
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ────────────────────────────────────────────────────────────────────────────────
-- Backfill existing users who have no categories yet
-- ────────────────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  usr         RECORD;
  cat_map     JSONB := '{}';
  def_cat     RECORD;
  new_cat_id  UUID;
  def_sub     RECORD;
  def_brand   RECORD;
BEGIN
  FOR usr IN
    SELECT u.id FROM users u
    WHERE NOT EXISTS (
      SELECT 1 FROM categories c WHERE c.user_id = u.id
    )
  LOOP
    cat_map := '{}';

    FOR def_cat IN
      SELECT * FROM categories WHERE user_id IS NULL AND is_default = true
    LOOP
      new_cat_id := gen_random_uuid();
      INSERT INTO categories (id, user_id, name, icon, color, is_default)
      VALUES (new_cat_id, usr.id, def_cat.name, def_cat.icon, def_cat.color, false);
      cat_map := cat_map || jsonb_build_object(def_cat.id::text, new_cat_id::text);
    END LOOP;

    FOR def_sub IN
      SELECT * FROM subcategories WHERE user_id IS NULL AND is_default = true
    LOOP
      INSERT INTO subcategories (id, user_id, category_id, name, is_default)
      VALUES (
        gen_random_uuid(), usr.id,
        (cat_map->>(def_sub.category_id::text))::uuid,
        def_sub.name, false
      );
    END LOOP;

    FOR def_brand IN
      SELECT * FROM brands WHERE user_id IS NULL AND is_default = true
    LOOP
      INSERT INTO brands (id, user_id, category_id, name, color, is_default)
      VALUES (
        gen_random_uuid(), usr.id,
        (cat_map->>(def_brand.category_id::text))::uuid,
        def_brand.name, def_brand.color, false
      );
    END LOOP;

  END LOOP;
END;
$$;
