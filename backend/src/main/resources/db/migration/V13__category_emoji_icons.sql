-- Replace Material icon names on default/user-copy categories with emoji,
-- and assign emoji to default subcategories (icon was NULL for all subcategories).
-- Matches by name, so catches both global defaults (user_id IS NULL) and user copies.

-- ────────────────────────────────────────────────────────────────────────────────
-- Categories
-- ────────────────────────────────────────────────────────────────────────────────
UPDATE app.categories SET icon = '🍽️' WHERE name = 'Food & Dining';
UPDATE app.categories SET icon = '🛒'  WHERE name = 'Groceries';
UPDATE app.categories SET icon = '🚗'  WHERE name = 'Transportation';
UPDATE app.categories SET icon = '🛍️' WHERE name = 'Shopping';
UPDATE app.categories SET icon = '🎬'  WHERE name = 'Entertainment';
UPDATE app.categories SET icon = '🧾'  WHERE name = 'Bills & Utilities';
UPDATE app.categories SET icon = '🏥'  WHERE name = 'Healthcare';
UPDATE app.categories SET icon = '🎓'  WHERE name = 'Education';
UPDATE app.categories SET icon = '✈️'  WHERE name = 'Travel';
UPDATE app.categories SET icon = '📦'  WHERE name = 'Other';

-- ────────────────────────────────────────────────────────────────────────────────
-- Subcategories
-- ────────────────────────────────────────────────────────────────────────────────

-- Food & Dining
UPDATE app.subcategories SET icon = '🍴' WHERE name = 'Restaurants';
UPDATE app.subcategories SET icon = '🍔' WHERE name = 'Fast Food';
UPDATE app.subcategories SET icon = '☕' WHERE name = 'Coffee & Tea';

-- Transportation
UPDATE app.subcategories SET icon = '🚕' WHERE name = 'Taxi';
UPDATE app.subcategories SET icon = '🚌' WHERE name = 'Public Transport';
UPDATE app.subcategories SET icon = '⛽' WHERE name = 'Fuel';
UPDATE app.subcategories SET icon = '🅿️' WHERE name = 'Parking';

-- Shopping
UPDATE app.subcategories SET icon = '👕' WHERE name = 'Clothing';
UPDATE app.subcategories SET icon = '💻' WHERE name = 'Electronics';
UPDATE app.subcategories SET icon = '🏡' WHERE name = 'Home & Garden';

-- Entertainment
UPDATE app.subcategories SET icon = '🎬' WHERE name = 'Movies';
UPDATE app.subcategories SET icon = '🎮' WHERE name = 'Gaming';
UPDATE app.subcategories SET icon = '⚽' WHERE name = 'Sports';

-- Groceries
UPDATE app.subcategories SET icon = '🥦' WHERE name = 'Fresh Produce';
UPDATE app.subcategories SET icon = '🥖' WHERE name = 'Bakery';
UPDATE app.subcategories SET icon = '🥩' WHERE name = 'Meat & Fish';
UPDATE app.subcategories SET icon = '🧊' WHERE name = 'Frozen Food';
UPDATE app.subcategories SET icon = '🧴' WHERE name = 'Household Essentials';

-- Bills & Utilities
UPDATE app.subcategories SET icon = '⚡' WHERE name = 'Electricity';
UPDATE app.subcategories SET icon = '🔥' WHERE name = 'Gas';
UPDATE app.subcategories SET icon = '💧' WHERE name = 'Water';
UPDATE app.subcategories SET icon = '📡' WHERE name = 'Broadband & Phone';
UPDATE app.subcategories SET icon = '🏛️' WHERE name = 'Council Tax';
UPDATE app.subcategories SET icon = '📺' WHERE name = 'TV Licence';

-- Healthcare
UPDATE app.subcategories SET icon = '💊' WHERE name = 'GP & Prescriptions';
UPDATE app.subcategories SET icon = '🦷' WHERE name = 'Dentist';
UPDATE app.subcategories SET icon = '👓' WHERE name = 'Optician';
UPDATE app.subcategories SET icon = '💊' WHERE name = 'Pharmacy';
UPDATE app.subcategories SET icon = '🧠' WHERE name = 'Mental Health';

-- Education
UPDATE app.subcategories SET icon = '✏️' WHERE name = 'School Supplies';
UPDATE app.subcategories SET icon = '🎓' WHERE name = 'University & Tuition';
UPDATE app.subcategories SET icon = '💻' WHERE name = 'Online Courses';
UPDATE app.subcategories SET icon = '📚' WHERE name = 'Books & Stationery';
UPDATE app.subcategories SET icon = '👨‍🏫' WHERE name = 'Tutoring';

-- Travel
UPDATE app.subcategories SET icon = '✈️' WHERE name = 'Flights';
UPDATE app.subcategories SET icon = '🏨' WHERE name = 'Hotels & Accommodation';
UPDATE app.subcategories SET icon = '🚗' WHERE name = 'Car Hire';
UPDATE app.subcategories SET icon = '🛡️' WHERE name = 'Travel Insurance';
UPDATE app.subcategories SET icon = '🎡' WHERE name = 'Activities & Days Out';

-- Other
UPDATE app.subcategories SET icon = '❤️' WHERE name = 'Charity & Donations';
UPDATE app.subcategories SET icon = '🎁' WHERE name = 'Gifts';
UPDATE app.subcategories SET icon = '💵' WHERE name = 'ATM & Cash';
UPDATE app.subcategories SET icon = '💳' WHERE name = 'Fees & Charges';
UPDATE app.subcategories SET icon = '📦' WHERE name = 'Miscellaneous';
