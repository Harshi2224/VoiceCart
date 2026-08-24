/**
 * Smart Suggestions Engine
 * Computes recommendations across 3 categories:
 * 1. History / Restock: frequently bought or due for replenishment
 * 2. Seasonal & On-Sale: items currently discounted or in-season
 * 3. Smart Substitutes & Complementary Items: related/complementary products for items in shopping list
 */

import { PRODUCTS } from '../data/products.js';
import { getStoredHistory } from './storage.js';

// Complementary product mappings
const COMPLEMENTARY_MAP = {
  // Milk -> Bread, Eggs, Tea, Coffee, Cookies/Croissants
  'prod-8': ['prod-20', 'prod-21', 'prod-14', 'prod-18', 'prod-22'],
  'prod-9': ['prod-20', 'prod-21', 'prod-14', 'prod-18', 'prod-22'],
  'prod-10': ['prod-20', 'prod-21', 'prod-18', 'prod-22'],
  'prod-11': ['prod-20', 'prod-21', 'prod-18', 'prod-22'],

  // Eggs -> Bread, Butter Croissants, Tomatoes, Spinach
  'prod-14': ['prod-20', 'prod-21', 'prod-22', 'prod-6', 'prod-7'],

  // Bread -> Cheese, Eggs, Tea, Coffee
  'prod-20': ['prod-13', 'prod-14', 'prod-18', 'prod-19', 'prod-8'],
  'prod-21': ['prod-13', 'prod-14', 'prod-18', 'prod-19', 'prod-8'],

  // Pasta -> Olive Oil, Tomatoes, Cheese
  'prod-28': ['prod-27', 'prod-6', 'prod-13'],

  // Rice -> Toor Dal, Olive Oil, Tomatoes, Spinach
  'prod-26': ['prod-36', 'prod-27', 'prod-6', 'prod-7'],

  // Toor Dal -> Basmati Rice, Tomatoes, Olive Oil
  'prod-36': ['prod-26', 'prod-6', 'prod-27'],

  // Tea / Coffee -> Bread, Croissants, Milk, Dark Chocolate
  'prod-18': ['prod-20', 'prod-22', 'prod-8', 'prod-24'],
  'prod-19': ['prod-20', 'prod-22', 'prod-8', 'prod-24'],

  // Apples / Fruits -> Bananas, Oranges, Strawberries, Greek Yogurt
  'prod-1': ['prod-3', 'prod-4', 'prod-5', 'prod-12'],
  'prod-2': ['prod-3', 'prod-4', 'prod-5', 'prod-12'],
  'prod-3': ['prod-1', 'prod-4', 'prod-5', 'prod-12'],
  'prod-4': ['prod-1', 'prod-3', 'prod-5', 'prod-12'],
  'prod-5': ['prod-1', 'prod-3', 'prod-4', 'prod-12'],

  // Toothpaste -> Soap, Shampoo
  'prod-29': ['prod-31', 'prod-32'],
  'prod-30': ['prod-31', 'prod-32'],

  // Soap -> Shampoo, Toothpaste, Paper Towels
  'prod-31': ['prod-32', 'prod-29', 'prod-33'],
};

/**
 * Get all smart recommendations.
 * @param {Array} currentShoppingList - Current items in the user's shopping list
 * @returns {Object} { historySuggestions, seasonalSaleSuggestions, substituteSuggestions }
 */
export function getSmartRecommendations(currentShoppingList = []) {
  const history = getStoredHistory() || [];
  const currentProductIds = new Set(
    currentShoppingList.map((item) => item.productId).filter(Boolean)
  );
  const currentNames = new Set(
    currentShoppingList.map((item) => (item.name || '').toLowerCase())
  );

  // Helper to check if item is already in shopping list
  const isAlreadyInList = (product) => {
    if (!product) return false;
    return currentProductIds.has(product.id) || currentNames.has((product.name || '').toLowerCase());
  };

  // 1. History & Repeat Purchase Recommendations
  const historySuggestions = [];
  const addedHistIds = new Set();

  history.forEach((histItem) => {
    const product = PRODUCTS.find(
      (p) => p.id === histItem.productId || (p.name && p.name.toLowerCase() === (histItem.name || '').toLowerCase())
    );
    if (product && !isAlreadyInList(product) && !addedHistIds.has(product.id)) {
      addedHistIds.add(product.id);
      const isDueRestock = (histItem.lastPurchasedDaysAgo || 0) >= (histItem.repeatIntervalDays || 4);
      historySuggestions.push({
        product,
        type: 'history',
        reason: isDueRestock ? 'Due for restock' : (histItem.reason || 'Frequently purchased'),
        priority: histItem.frequency || 1,
      });
    }
  });

  // If history is small or empty, add popular household staples as suggestions
  if (historySuggestions.length < 3) {
    const stapleIds = ['prod-8', 'prod-1', 'prod-20', 'prod-26', 'prod-14', 'prod-15'];
    stapleIds.forEach((id) => {
      const prod = PRODUCTS.find((p) => p.id === id);
      if (prod && !isAlreadyInList(prod) && !addedHistIds.has(prod.id)) {
        addedHistIds.add(prod.id);
        historySuggestions.push({
          product: prod,
          type: 'staple',
          reason: 'Everyday Grocery Staple',
          priority: 2,
        });
      }
    });
  }

  historySuggestions.sort((a, b) => b.priority - a.priority);

  // 2. Seasonal & On-Sale Recommendations
  const seasonalSaleSuggestions = [];
  const addedSaleIds = new Set();

  PRODUCTS.forEach((product) => {
    if (!isAlreadyInList(product) && !addedSaleIds.has(product.id)) {
      if (product.onSale && product.seasonal) {
        addedSaleIds.add(product.id);
        seasonalSaleSuggestions.push({
          product,
          type: 'seasonal-sale',
          reason: product.badge || 'Seasonal Special & On Sale',
        });
      } else if (product.onSale) {
        addedSaleIds.add(product.id);
        seasonalSaleSuggestions.push({
          product,
          type: 'sale',
          reason: product.badge || 'Special Discount',
        });
      } else if (product.seasonal) {
        addedSaleIds.add(product.id);
        seasonalSaleSuggestions.push({
          product,
          type: 'seasonal',
          reason: product.badge || 'In Season Now',
        });
      }
    }
  });

  // 3. Substitutes & Complementary Items Recommendations
  const substituteSuggestions = [];
  const addedSubIds = new Set();

  // Find complementary products for items in list
  currentShoppingList.forEach((listItem) => {
    const matchedProduct = PRODUCTS.find(
      (p) => p.id === listItem.productId || (p.name && p.name.toLowerCase() === (listItem.name || '').toLowerCase())
    );

    if (matchedProduct) {
      // Complementary pairings
      const compIds = COMPLEMENTARY_MAP[matchedProduct.id] || [];
      compIds.forEach((cId) => {
        const compProduct = PRODUCTS.find((p) => p.id === cId);
        if (compProduct && !isAlreadyInList(compProduct) && !addedSubIds.has(compProduct.id)) {
          addedSubIds.add(compProduct.id);
          substituteSuggestions.push({
            product: compProduct,
            type: 'complementary',
            reason: `Pairs well with ${matchedProduct.name}`,
            sourceProduct: matchedProduct,
          });
        }
      });

      // Direct substitutes
      (matchedProduct.substituteIds || []).forEach((subId) => {
        const subProduct = PRODUCTS.find((p) => p.id === subId);
        if (subProduct && !isAlreadyInList(subProduct) && !addedSubIds.has(subProduct.id)) {
          addedSubIds.add(subProduct.id);
          substituteSuggestions.push({
            product: subProduct,
            type: 'substitute',
            reason: `Alternative for ${matchedProduct.name}`,
            sourceProduct: matchedProduct,
          });
        }
      });
    }
  });

  // Also include out-of-stock substitutes or trending items if substitute list is small
  if (substituteSuggestions.length < 2) {
    const trendingIds = ['prod-24', 'prod-25', 'prod-18', 'prod-12', 'prod-28'];
    trendingIds.forEach((tId) => {
      const prod = PRODUCTS.find((p) => p.id === tId);
      if (prod && !isAlreadyInList(prod) && !addedSubIds.has(prod.id)) {
        addedSubIds.add(prod.id);
        substituteSuggestions.push({
          product: prod,
          type: 'trending',
          reason: 'Popular with shoppers',
          sourceProduct: null,
        });
      }
    });
  }

  return {
    historySuggestions: historySuggestions.slice(0, 6),
    seasonalSaleSuggestions: seasonalSaleSuggestions.slice(0, 6),
    substituteSuggestions: substituteSuggestions.slice(0, 6),
  };
}
