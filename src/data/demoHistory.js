/**
 * Initial demo data to seed localStorage on first launch.
 * Clearly identified as demonstration data for technical assessment review.
 */

export const INITIAL_SHOPPING_HISTORY = [
  {
    productId: 'prod-8',
    name: 'Whole Milk 1L',
    category: 'Dairy',
    frequency: 4,
    lastPurchasedDaysAgo: 5,
    repeatIntervalDays: 4, // Due for restock
    reason: 'Bought frequently',
  },
  {
    productId: 'prod-1',
    name: 'Organic Apples',
    category: 'Produce',
    frequency: 3,
    lastPurchasedDaysAgo: 6,
    repeatIntervalDays: 5, // Due for restock
    reason: 'Weekly staple',
  },
  {
    productId: 'prod-20',
    name: 'Artisan Sourdough Bread',
    category: 'Bakery',
    frequency: 3,
    lastPurchasedDaysAgo: 7,
    repeatIntervalDays: 6, // Due for restock
    reason: 'Regular breakfast item',
  },
  {
    productId: 'prod-15',
    name: 'Mineral Water 1L',
    category: 'Beverages',
    frequency: 5,
    lastPurchasedDaysAgo: 3,
    repeatIntervalDays: 3,
    reason: 'Frequent purchase',
  },
];

export const INITIAL_PREFERENCES = {
  favoriteBrands: ['FreshFarm', 'DairyPure', 'Colgate', 'Dove', 'BakersArt'],
  dietary: ['Organic', 'Vegetarian'],
  preferredCurrency: '₹',
  defaultLanguage: 'en-US',
};

export const INITIAL_RECENT_COMMANDS = [
  { id: 'cmd-1', text: 'Add 2 bottles of water', intent: 'ADD', success: true, timestamp: Date.now() - 3600000 },
  { id: 'cmd-2', text: 'Find toothpaste under 100 rupees', intent: 'SEARCH', success: true, timestamp: Date.now() - 1800000 },
];
