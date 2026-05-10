// Keyword → emoji mapping for auto-suggesting icons on category/subcategory names.
// Rules are evaluated in order; first match wins. Multi-word phrases are checked
// via substring match on the lowercased name; single words use word boundary matching.

type EmojiRule = [keywords: string[], emoji: string]

const RULES: EmojiRule[] = [
  // Subcategory-level specifics first (more specific → general)
  [['fast food', 'takeaway', 'takeout', 'drive-thru'], '🍔'],
  [['coffee', 'café', 'cafe', 'tea', 'espresso', 'latte'], '☕'],
  [['restaurants', 'restaurant', 'dining out'], '🍴'],
  [['pizza'], '🍕'],
  [['sushi', 'ramen', 'noodle'], '🍱'],
  [['fresh produce', 'produce', 'vegetables', 'fruit', 'veg'], '🥦'],
  [['bakery', 'bread', 'baked', 'pastry'], '🥖'],
  [['meat & fish', 'meat', 'fish', 'seafood', 'butcher'], '🥩'],
  [['frozen food', 'frozen'], '🧊'],
  [['household essentials', 'household', 'cleaning supplies', 'cleaning'], '🧴'],
  [['taxi', 'cab', 'ride hailing', 'minicab'], '🚕'],
  [['public transport', 'bus', 'metro', 'subway', 'tube', 'tram', 'rail'], '🚌'],
  [['fuel', 'petrol', 'diesel', 'gas station'], '⛽'],
  [['parking'], '🅿️'],
  [['train', 'rail', 'national rail'], '🚆'],
  [['flights', 'flight', 'airline', 'airport'], '✈️'],
  [['hotel', 'hotels', 'accommodation', 'hostel', 'airbnb', 'b&b'], '🏨'],
  [['car hire', 'car rental', 'hire car', 'vehicle rental'], '🚗'],
  [['travel insurance', 'insurance'], '🛡️'],
  [['activities', 'sightseeing', 'excursion', 'days out', 'attraction'], '🎡'],
  [['clothing', 'clothes', 'fashion', 'apparel', 'outfit', 'dress', 'shoes', 'footwear'], '👕'],
  [['electronics', 'gadgets', 'devices', 'tech accessories'], '💻'],
  [['home & garden', 'garden', 'gardening', 'home improvement', 'diy'], '🏡'],
  [['furniture', 'sofa', 'bed', 'table', 'chair'], '🛋️'],
  [['toys', 'toy'], '🧸'],
  [['jewellery', 'jewelry', 'accessories', 'watch', 'rings'], '💍'],
  [['movies', 'movie', 'cinema', 'film', 'theatre', 'theater'], '🎬'],
  [['gaming', 'games', 'video game', 'console', 'playstation', 'xbox', 'nintendo', 'steam'], '🎮'],
  [['sports', 'sport', 'football', 'tennis', 'golf', 'swimming', 'running'], '⚽'],
  [['gym', 'fitness', 'exercise', 'workout', 'yoga', 'pilates'], '💪'],
  [['concert', 'live music', 'gig', 'festival'], '🎤'],
  [['bar', 'pub', 'nightclub', 'drinks', 'alcohol', 'wine', 'beer', 'cocktail'], '🍺'],
  [['streaming', 'netflix', 'disney', 'amazon prime', 'apple tv'], '📺'],
  [['spotify', 'music subscription', 'podcast'], '🎵'],
  [['electricity', 'electric', 'power bill'], '⚡'],
  [['broadband', 'internet', 'wifi', 'fibre'], '📡'],
  [['council tax', 'council'], '🏛️'],
  [['tv licence', 'tv license', 'television'], '📺'],
  [['phone', 'mobile', 'sim', 'cellular'], '📱'],
  [['rent', 'mortgage', 'landlord'], '🏠'],
  [['gp', 'prescriptions', 'prescription', 'doctor', 'nhs', 'physician'], '💊'],
  [['dentist', 'dental', 'teeth', 'orthodontist'], '🦷'],
  [['optician', 'glasses', 'optometrist', 'eye test', 'contact lens'], '👓'],
  [['pharmacy', 'chemist', 'medicine'], '💊'],
  [['mental health', 'therapy', 'counselling', 'counseling', 'therapist', 'psychiatrist'], '🧠'],
  [['hospital', 'clinic', 'a&e', 'emergency'], '🏥'],
  [['spa', 'massage', 'beauty treatment', 'salon', 'barber', 'hair'], '💆'],
  [['vitamins', 'supplements', 'protein', 'health supplements'], '💊'],
  [['school supplies', 'stationery', 'pens', 'pencils', 'art supplies'], '✏️'],
  [['university & tuition', 'university', 'tuition', 'college', 'academic'], '🎓'],
  [['online courses', 'online course', 'e-learning', 'udemy', 'coursera', 'skillshare'], '🖥️'],
  [['books & stationery', 'books', 'textbooks', 'bookshop', 'bookstore'], '📚'],
  [['tutoring', 'tutor', 'private tuition', 'lesson'], '👨‍🏫'],
  [['charity', 'donation', 'donations', 'fundraising', 'nonprofit'], '❤️'],
  [['gifts', 'gift', 'present', 'birthday present'], '🎁'],
  [['atm', 'cash withdrawal', 'cash machine'], '💵'],
  [['fees & charges', 'fees', 'charges', 'fine', 'penalty', 'late fee'], '💳'],
  [['miscellaneous', 'misc', 'other'], '📦'],
  [['savings', 'saving', 'piggy bank'], '🐷'],
  [['investment', 'investing', 'stocks', 'shares', 'etf', 'crypto'], '📈'],
  [['pension', 'retirement', '401k', 'isa'], '🏦'],
  [['pet', 'pets', 'vet', 'veterinary', 'dog', 'cat', 'animal'], '🐾'],
  [['baby', 'childcare', 'nursery', 'nanny', 'daycare'], '👶'],
  [['kids', 'children', 'school fees', 'child'], '🧒'],
  [['wedding', 'marriage', 'honeymoon'], '💍'],
  [['subscriptions', 'subscription', 'membership'], '🔄'],
  [['books', 'book', 'reading', 'library'], '📚'],
  [['postage', 'shipping', 'delivery', 'courier', 'parcel'], '📦'],
  [['tools', 'tool', 'hardware', 'diy supplies'], '🔧'],
  [['software', 'app', 'saas', 'licence', 'license'], '🖥️'],
  [['work', 'business', 'office', 'professional'], '💼'],
  [['tax', 'self assessment', 'hmrc', 'vat', 'income tax'], '📄'],
  [['laundry', 'dry clean', 'dry cleaning'], '👔'],

  // Category-level general (less specific, catches broad names)
  [['food', 'dining', 'eat', 'meal', 'lunch', 'dinner', 'breakfast'], '🍽️'],
  [['groceries', 'grocery', 'supermarket'], '🛒'],
  [['transport', 'transportation', 'commute', 'travel expense'], '🚗'],
  [['shopping', 'shop', 'retail', 'purchase'], '🛍️'],
  [['entertainment', 'leisure', 'fun'], '🎬'],
  [['bills', 'utilities', 'utility'], '🧾'],
  [['health', 'healthcare', 'medical', 'wellbeing', 'wellness'], '🏥'],
  [['education', 'learning', 'study', 'school', 'training'], '🎓'],
  [['travel', 'holiday', 'vacation', 'trip', 'abroad'], '✈️'],
  [['gas', 'heating'], '🔥'],
  [['water'], '💧'],
  [['car', 'vehicle', 'auto', 'automobile', 'motoring', 'mot', 'service'], '🚗'],
]

export function suggestEmoji(name: string): string | null {
  if (!name.trim()) return null
  const lower = name.toLowerCase().trim()

  for (const [keywords, emoji] of RULES) {
    for (const kw of keywords) {
      if (lower === kw || lower.includes(kw)) return emoji
    }
  }

  return null
}
