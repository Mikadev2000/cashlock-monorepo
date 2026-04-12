-- Default categories, subcategories, and brands (user_id NULL = global/shared default)

-- ────────────────────────────────────────────────────────────────────────────────
-- Categories
-- ────────────────────────────────────────────────────────────────────────────────
INSERT INTO categories (id, user_id, name, icon, color, is_default) VALUES
  (gen_random_uuid(), NULL, 'Food & Dining',    'restaurant',      '#FF6B6B', true),
  (gen_random_uuid(), NULL, 'Groceries',        'groceries',       '#FF6B6B', true),
  (gen_random_uuid(), NULL, 'Transportation',   'directions_car',  '#4ECDC4', true),
  (gen_random_uuid(), NULL, 'Shopping',         'shopping_bag',    '#45B7D1', true),
  (gen_random_uuid(), NULL, 'Entertainment',    'movie',           '#96CEB4', true),
  (gen_random_uuid(), NULL, 'Bills & Utilities','receipt',         '#FFEAA7', true),
  (gen_random_uuid(), NULL, 'Healthcare',       'local_hospital',  '#DDA0DD', true),
  (gen_random_uuid(), NULL, 'Education',        'school',          '#98D8C8', true),
  (gen_random_uuid(), NULL, 'Travel',           'flight',          '#F7DC6F', true),
  (gen_random_uuid(), NULL, 'Other',            'category',        '#BDC3C7', true);

-- ────────────────────────────────────────────────────────────────────────────────
-- Subcategories
-- Join against category name so we don't need to hard-code UUIDs.
-- ────────────────────────────────────────────────────────────────────────────────
INSERT INTO subcategories (id, user_id, category_id, name, is_default)
SELECT gen_random_uuid(), NULL, c.id, sub.name, true
FROM (VALUES
  ('Food & Dining',  'Restaurants'),
  ('Food & Dining',  'Fast Food'),
  ('Food & Dining',  'Coffee & Tea'),
  ('Transportation', 'Taxi'),
  ('Transportation', 'Public Transport'),
  ('Transportation', 'Fuel'),
  ('Transportation', 'Parking'),
  ('Shopping',       'Clothing'),
  ('Shopping',       'Electronics'),
  ('Shopping',       'Home & Garden'),
  ('Entertainment',    'Movies'),
  ('Entertainment',    'Gaming'),
  ('Entertainment',    'Sports'),
  -- Groceries
  ('Groceries',        'Fresh Produce'),
  ('Groceries',        'Bakery'),
  ('Groceries',        'Meat & Fish'),
  ('Groceries',        'Frozen Food'),
  ('Groceries',        'Household Essentials'),
  -- Bills & Utilities
  ('Bills & Utilities','Electricity'),
  ('Bills & Utilities','Gas'),
  ('Bills & Utilities','Water'),
  ('Bills & Utilities','Broadband & Phone'),
  ('Bills & Utilities','Council Tax'),
  ('Bills & Utilities','TV Licence'),
  -- Healthcare
  ('Healthcare',       'GP & Prescriptions'),
  ('Healthcare',       'Dentist'),
  ('Healthcare',       'Optician'),
  ('Healthcare',       'Pharmacy'),
  ('Healthcare',       'Mental Health'),
  -- Education
  ('Education',        'School Supplies'),
  ('Education',        'University & Tuition'),
  ('Education',        'Online Courses'),
  ('Education',        'Books & Stationery'),
  ('Education',        'Tutoring'),
  -- Travel
  ('Travel',           'Flights'),
  ('Travel',           'Hotels & Accommodation'),
  ('Travel',           'Car Hire'),
  ('Travel',           'Travel Insurance'),
  ('Travel',           'Activities & Days Out'),
  -- Other
  ('Other',            'Charity & Donations'),
  ('Other',            'Gifts'),
  ('Other',            'ATM & Cash'),
  ('Other',            'Fees & Charges'),
  ('Other',            'Miscellaneous')
) AS sub(category_name, name)
JOIN categories c ON c.name = sub.category_name AND c.user_id IS NULL AND c.is_default = true;

-- ────────────────────────────────────────────────────────────────────────────────
-- Brands
-- ────────────────────────────────────────────────────────────────────────────────
INSERT INTO brands (id, user_id, category_id, name, color, is_default)
SELECT gen_random_uuid(), NULL, c.id, b.name, b.color, true
FROM (VALUES
  -- Groceries
  ('Groceries',        'Tesco',                      '#00539F'),
  ('Groceries',        'Sainsbury''s',               '#FF8200'),
  ('Groceries',        'ASDA',                       '#00A651'),
  ('Groceries',        'Morrisons',                  '#005A2B'),
  ('Groceries',        'Waitrose',                   '#008B4A'),
  ('Groceries',        'M&S Food',                   '#6B2C91'),
  -- Food & Dining
  ('Food & Dining',    'Greggs',                     '#0066CC'),
  ('Food & Dining',    'Pret A Manger',              '#CC0000'),
  ('Food & Dining',    'Costa Coffee',               '#6B2737'),
  ('Food & Dining',    'Caffè Nero',                 '#000000'),
  ('Food & Dining',    'Nando''s',                   '#D2001F'),
  ('Food & Dining',    'Wagamama',                   '#FFD700'),
  ('Food & Dining',    'Pizza Express',              '#E30613'),
  ('Food & Dining',    'Deliveroo',                  '#00CCBC'),
  ('Food & Dining',    'Just Eat',                   '#FF8000'),
  ('Food & Dining',    'McDonald''s',                '#FFC72C'),
  ('Food & Dining',    'KFC',                        '#E4002B'),
  ('Food & Dining',    'Subway',                     '#009639'),
  ('Food & Dining',    'Starbucks',                  '#00704A'),
  -- Transportation
  ('Transportation',   'Uber',                       '#000000'),
  ('Transportation',   'Addison Lee',                '#000080'),
  ('Transportation',   'Bolt',                       '#34D186'),
  ('Transportation',   'TfL',                        '#0019A8'),
  ('Transportation',   'National Rail',              '#004B87'),
  ('Transportation',   'Trainline',                  '#0052CC'),
  ('Transportation',   'Shell',                      '#FFCC00'),
  ('Transportation',   'BP',                         '#005A2B'),
  ('Transportation',   'Tesco Petrol',               '#00539F'),
  ('Transportation',   'Esso',                       '#FF0000'),
  ('Transportation',   'Lyft',                       '#FF00BF'),
  -- Shopping
  ('Shopping',         'Amazon',                     '#FF9900'),
  ('Shopping',         'John Lewis',                 '#003366'),
  ('Shopping',         'Argos',                      '#E32119'),
  ('Shopping',         'Next',                       '#000000'),
  ('Shopping',         'H&M',                        '#E50000'),
  ('Shopping',         'Primark',                    '#004B87'),
  ('Shopping',         'Zara',                       '#000000'),
  ('Shopping',         'ASOS',                       '#0770CF'),
  ('Shopping',         'Currys',                     '#0066CC'),
  ('Shopping',         'B&Q',                        '#FF6600'),
  ('Shopping',         'Homebase',                   '#FF3333'),
  ('Shopping',         'Wickes',                     '#FF9900'),
  ('Shopping',         'IKEA',                       '#0051BA'),
  -- Entertainment
  ('Entertainment',    'Netflix',                    '#E50914'),
  ('Entertainment',    'BBC iPlayer',                '#FF6600'),
  ('Entertainment',    'Disney+',                    '#113CCF'),
  ('Entertainment',    'Amazon Prime',               '#FF9900'),
  ('Entertainment',    'Spotify',                    '#1DB954'),
  ('Entertainment',    'Odeon',                      '#FFD700'),
  ('Entertainment',    'Cineworld',                  '#FF0000'),
  ('Entertainment',    'Vue',                        '#E30613'),
  ('Entertainment',    'PlayStation',                '#003087'),
  ('Entertainment',    'Xbox',                       '#107C10'),
  ('Entertainment',    'Nintendo',                   '#E60012'),
  -- Bills & Utilities
  ('Bills & Utilities','British Gas',                '#0066CC'),
  ('Bills & Utilities','EDF Energy',                 '#FF6600'),
  ('Bills & Utilities','E.ON',                       '#FF0000'),
  ('Bills & Utilities','SSE',                        '#004B87'),
  ('Bills & Utilities','Octopus Energy',             '#FF1493'),
  ('Bills & Utilities','Thames Water',               '#0066CC'),
  ('Bills & Utilities','BT',                         '#5514B4'),
  ('Bills & Utilities','Sky',                        '#0018A8'),
  ('Bills & Utilities','Virgin Media',               '#FF0000'),
  ('Bills & Utilities','EE',                         '#FFD320'),
  ('Bills & Utilities','O2',                         '#0066CC'),
  ('Bills & Utilities','Three',                      '#7C4DFF'),
  ('Bills & Utilities','Vodafone',                   '#E60000'),
  -- Healthcare
  ('Healthcare',       'Boots',                      '#0066CC'),
  ('Healthcare',       'Superdrug',                  '#FF6600'),
  ('Healthcare',       'LloydsPharmacy',             '#00A651'),
  ('Healthcare',       'Bupa',                       '#0066CC'),
  ('Healthcare',       'Specsavers',                 '#00A651'),
  ('Healthcare',       'Vision Express',             '#FF0000'),
  -- Education
  ('Education',        'Pearson',                    '#0066CC'),
  ('Education',        'Oxford University Press',    '#002147'),
  ('Education',        'Cambridge University Press', '#A3C1AD'),
  ('Education',        'WHSmith',                    '#E30613'),
  ('Education',        'Waterstones',                '#FF6600'),
  -- Travel
  ('Travel',           'British Airways',            '#075AAA'),
  ('Travel',           'easyJet',                    '#FF6600'),
  ('Travel',           'Ryanair',                    '#073590'),
  ('Travel',           'Virgin Atlantic',            '#E10A0A'),
  ('Travel',           'Jet2',                       '#FF6600'),
  ('Travel',           'Booking.com',                '#003580'),
  ('Travel',           'Expedia',                    '#FFC72C'),
  ('Travel',           'Premier Inn',                '#5A1E6B'),
  ('Travel',           'Travelodge',                 '#0066CC'),
  ('Travel',           'Holiday Inn',                '#0F7B0F'),
  -- Other
  ('Other',            'PayPal',                     '#0070BA'),
  ('Other',            'Apple',                      '#000000'),
  ('Other',            'Google',                     '#4285F4'),
  ('Other',            'Post Office',                '#E60000')
) AS b(category_name, name, color)
JOIN categories c ON c.name = b.category_name AND c.user_id IS NULL AND c.is_default = true;
