-- Add subcategories for Groceries, Healthcare, Education, Travel, and Other.
-- These are seeded as user-owned rows for existing users via the backfill below,
-- and will be copied automatically for new users by the handle_new_user trigger.

-- ────────────────────────────────────────────────────────────────────────────────
-- Add to global seed template (user_id IS NULL)
-- ────────────────────────────────────────────────────────────────────────────────
INSERT INTO subcategories (id, user_id, category_id, name, is_default)
SELECT gen_random_uuid(), NULL, c.id, sub.name, true
FROM (VALUES
  ('Groceries',  'Fresh Produce'),
  ('Groceries',  'Bakery'),
  ('Groceries',  'Meat & Fish'),
  ('Groceries',  'Frozen Food'),
  ('Groceries',  'Household Essentials'),
  ('Healthcare', 'GP & Prescriptions'),
  ('Healthcare', 'Dentist'),
  ('Healthcare', 'Optician'),
  ('Healthcare', 'Pharmacy'),
  ('Healthcare', 'Mental Health'),
  ('Education',  'School Supplies'),
  ('Education',  'University & Tuition'),
  ('Education',  'Online Courses'),
  ('Education',  'Books & Stationery'),
  ('Education',  'Tutoring'),
  ('Travel',     'Flights'),
  ('Travel',     'Hotels & Accommodation'),
  ('Travel',     'Car Hire'),
  ('Travel',     'Travel Insurance'),
  ('Travel',     'Activities & Days Out'),
  ('Other',      'Charity & Donations'),
  ('Other',      'Gifts'),
  ('Other',      'ATM & Cash'),
  ('Other',      'Fees & Charges'),
  ('Other',      'Miscellaneous')
) AS sub(category_name, name)
JOIN categories c ON c.name = sub.category_name AND c.user_id IS NULL AND c.is_default = true;

-- ────────────────────────────────────────────────────────────────────────────────
-- Backfill existing users
-- ────────────────────────────────────────────────────────────────────────────────
INSERT INTO subcategories (id, user_id, category_id, name, is_default)
SELECT gen_random_uuid(), uc.user_id, uc.id, sub.name, false
FROM (VALUES
  ('Groceries',  'Fresh Produce'),
  ('Groceries',  'Bakery'),
  ('Groceries',  'Meat & Fish'),
  ('Groceries',  'Frozen Food'),
  ('Groceries',  'Household Essentials'),
  ('Healthcare', 'GP & Prescriptions'),
  ('Healthcare', 'Dentist'),
  ('Healthcare', 'Optician'),
  ('Healthcare', 'Pharmacy'),
  ('Healthcare', 'Mental Health'),
  ('Education',  'School Supplies'),
  ('Education',  'University & Tuition'),
  ('Education',  'Online Courses'),
  ('Education',  'Books & Stationery'),
  ('Education',  'Tutoring'),
  ('Travel',     'Flights'),
  ('Travel',     'Hotels & Accommodation'),
  ('Travel',     'Car Hire'),
  ('Travel',     'Travel Insurance'),
  ('Travel',     'Activities & Days Out'),
  ('Other',      'Charity & Donations'),
  ('Other',      'Gifts'),
  ('Other',      'ATM & Cash'),
  ('Other',      'Fees & Charges'),
  ('Other',      'Miscellaneous')
) AS sub(category_name, name)
-- Match to each user's own copy of the category (seeded by V7)
JOIN categories uc ON uc.name = sub.category_name AND uc.user_id IS NOT NULL
-- Skip if the user already has this subcategory (idempotent)
WHERE NOT EXISTS (
  SELECT 1 FROM subcategories s
  WHERE s.user_id = uc.user_id
    AND s.category_id = uc.id
    AND s.name = sub.name
);
