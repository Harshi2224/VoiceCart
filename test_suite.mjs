/**
 * Automated Verification Test Suite for Voice Command Shopping Assistant.
 * Validates deterministic command parsing, search filtering, recommendation engine,
 * and category groupings against the assignment specifications.
 */

import { parseCommand } from './src/utils/commandParser.js';
import { filterProducts, findBestProductMatch, getProductSubstitutes } from './src/utils/searchFilter.js';
import { getSmartRecommendations } from './src/utils/recommendations.js';
import { PRODUCTS, CATEGORIES } from './src/data/products.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

console.log('\n========================================');
console.log('🧪 1. TESTING COMMAND PARSER - ADD INTENTS');
console.log('========================================');

const addTests = [
  { input: 'Add milk', expectedItem: 'Whole Milk 1L', expectedQty: 1, expectedCategory: 'Dairy' },
  { input: 'I need apples', expectedItem: 'Organic Apples', expectedQty: 1, expectedCategory: 'Produce' },
  { input: 'I want to buy bananas', expectedItem: 'Fresh Bananas', expectedQty: 1, expectedCategory: 'Produce' },
  { input: 'Add 2 bottles of water', expectedItem: 'Mineral Water 1L', expectedQty: 2, expectedCategory: 'Beverages' },
  { input: 'Buy 5 oranges', expectedItem: 'Fresh Oranges', expectedQty: 5, expectedCategory: 'Produce' },
  { input: 'दूध जोड़ें', expectedItem: 'Whole Milk 1L', expectedQty: 1, expectedCategory: 'Dairy' },
  { input: 'பால் சேர்', expectedItem: 'Whole Milk 1L', expectedQty: 1, expectedCategory: 'Dairy' },
];

for (const t of addTests) {
  const result = parseCommand(t.input);
  assert(result.intent === 'ADD', `Intent is ADD for "${t.input}"`);
  assert(result.item === t.expectedItem, `Item matched "${t.expectedItem}" (got "${result.item}") for "${t.input}"`);
  assert(result.quantity === t.expectedQty, `Quantity matched ${t.expectedQty} (got ${result.quantity}) for "${t.input}"`);
  assert(result.category === t.expectedCategory, `Category matched ${t.expectedCategory} for "${t.input}"`);
}

console.log('\n========================================');
console.log('🧪 2. TESTING COMMAND PARSER - REMOVE INTENTS');
console.log('========================================');

const removeTests = [
  { input: 'Remove milk from my list', expectedItem: 'Whole Milk 1L' },
  { input: 'Delete apples', expectedItem: 'Organic Apples' },
  { input: 'Take bread off my list', expectedItem: 'Artisan Sourdough Bread' },
  { input: 'दूध हटाएं', expectedItem: 'Whole Milk 1L' },
];

for (const t of removeTests) {
  const result = parseCommand(t.input);
  assert(result.intent === 'REMOVE', `Intent is REMOVE for "${t.input}"`);
  assert(result.item === t.expectedItem, `Item matches "${t.expectedItem}" (got "${result.item}")`);
}

console.log('\n========================================');
console.log('🧪 3. TESTING COMMAND PARSER - MODIFY INTENTS');
console.log('========================================');

const modifyTests = [
  { input: 'Change milk quantity to 3', expectedItem: 'Whole Milk 1L', expectedQty: 3 },
  { input: 'Make oranges 6', expectedItem: 'Fresh Oranges', expectedQty: 6 },
  { input: 'Update water to 4 bottles', expectedItem: 'Mineral Water 1L', expectedQty: 4 },
  { input: 'दूध की मात्रा 3 करें', expectedItem: 'Whole Milk 1L', expectedQty: 3 },
];

for (const t of modifyTests) {
  const result = parseCommand(t.input);
  assert(result.intent === 'MODIFY', `Intent is MODIFY for "${t.input}"`);
  assert(result.item === t.expectedItem, `Item matches "${t.expectedItem}"`);
  assert(result.quantity === t.expectedQty, `Quantity matches ${t.expectedQty} (got ${result.quantity})`);
}

console.log('\n========================================');
console.log('🧪 4. TESTING COMMAND PARSER - SEARCH INTENTS');
console.log('========================================');

const searchTests = [
  { input: 'Find me organic apples', expectedQuery: 'organic apples' },
  { input: 'Find toothpaste under 5 dollars', expectedMaxPrice: 5 },
  { input: 'Show Colgate under 100', expectedBrand: 'Colgate', expectedMaxPrice: 100 },
  { input: 'Find Dove soap between 50 and 150', expectedBrand: 'Dove', expectedMinPrice: 50, expectedMaxPrice: 150 },
];

for (const t of searchTests) {
  const result = parseCommand(t.input);
  assert(result.intent === 'SEARCH', `Intent is SEARCH for "${t.input}"`);
  if (t.expectedQuery) assert(result.query.includes(t.expectedQuery), `Query matches "${t.expectedQuery}"`);
  if (t.expectedBrand) assert(result.brand === t.expectedBrand, `Brand matches "${t.expectedBrand}"`);
  if (t.expectedMaxPrice) assert(result.maxPrice === t.expectedMaxPrice, `Max price matches ${t.expectedMaxPrice}`);
  if (t.expectedMinPrice) assert(result.minPrice === t.expectedMinPrice, `Min price matches ${t.expectedMinPrice}`);
}

console.log('\n========================================');
console.log('🧪 5. TESTING CATALOG FILTER ENGINE');
console.log('========================================');

const colgateProducts = filterProducts({ brand: 'Colgate' });
assert(colgateProducts.length >= 1, `Found ${colgateProducts.length} Colgate products`);

const toothpasteUnder5 = filterProducts({ query: 'toothpaste', maxPrice: 5 });
assert(toothpasteUnder5.length >= 1 && toothpasteUnder5.every(p => p.price <= 5), 'Found toothpaste under $5 (Colgate Total)');

const dairyProducts = filterProducts({ category: 'Dairy' });
assert(dairyProducts.length >= 5, `Found ${dairyProducts.length} Dairy products`);

console.log('\n========================================');
console.log('🧪 6. TESTING SUBSTITUTES & RECOMMENDATIONS');
console.log('========================================');

const wholeMilkMatch = findBestProductMatch('milk');
assert(wholeMilkMatch !== null, 'Found Whole Milk product match');
const milkSubs = getProductSubstitutes(wholeMilkMatch.id);
assert(milkSubs.length >= 1, `Found ${milkSubs.length} substitutes for whole milk (e.g. Oat Milk / Skimmed Milk)`);

const testList = [
  { id: '1', productId: wholeMilkMatch.id, name: wholeMilkMatch.name, category: 'Dairy', quantity: 1, price: 3.49 }
];
const recs = getSmartRecommendations(testList);
assert(recs.historySuggestions.length > 0, 'Generated history-based suggestions');
assert(recs.seasonalSaleSuggestions.length > 0, 'Generated seasonal/sale suggestions');
assert(recs.substituteSuggestions.length > 0, 'Generated substitute suggestions for items in list');

console.log('\n========================================');
console.log(`📊 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('========================================\n');

if (failed > 0) {
  process.exit(1);
} else {
  console.log('🎉 All automated tests passed successfully!');
}
