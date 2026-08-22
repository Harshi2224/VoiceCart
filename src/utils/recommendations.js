/**
 * Smart Suggestions Engine
 * Computes recommendations across 3 categories:
 * 1. History / Restock: frequently bought or due for replenishment
 * 2. Seasonal & On-Sale: items currently discounted or in-season
 * 3. Smart Substitutes: alternatives for items in the shopping list or unavailable products
 */

import { PRODUCTS } from '../data/products.js';
import { getStoredHistory } from './storage.js';

/**
 * Get all smart recommendations.
 * @param {Array} currentShoppingList - Current items in the user's shopping list
 * @returns {Object} { historySuggestions, seasonalSaleSuggestions, substituteSuggestions }
 */
export function getSmartRecommendations(currentShoppingList = []) {
  const history = getStoredHistory();
  const currentProductIds = new Set(
    currentShoppingList.map((item) => item.productId).filter(Boolean)
  );
  const currentNames = new Set(
    currentShoppingList.map((item) => item.name.toLowerCase())
  );

  // Helper to check if item is already in shopping list
  const isAlreadyInList = (product) => {
    return currentProductIds.has(product.id) || currentNames.has(product.name.toLowerCase());
  };

  // 1. History & Repeat Purchase Recommendations
  const historySuggestions = [];
  history.forEach((histItem) => {
    const product = PRODUCTS.find(
      (p) => p.id === histItem.productId || p.name.toLowerCase() === histItem.name.toLowerCase()
    );
    if (product && !isAlreadyInList(product)) {
      const isDueRestock = (histItem.lastPurchasedDaysAgo || 0) >= (histItem.repeatIntervalDays || 4);
      historySuggestions.push({
        product,
        type: 'history',
        reason: isDueRestock ? 'Due for restock' : (histItem.reason || 'Frequently purchased'),
        priority: histItem.frequency || 1,
      });
    }
  });

  // Sort history by priority/frequency
  historySuggestions.sort((a, b) => b.priority - a.priority);

  // 2. Seasonal & On-Sale Recommendations
  const seasonalSaleSuggestions = [];
  PRODUCTS.forEach((product) => {
    if (!isAlreadyInList(product)) {
      if (product.onSale && product.seasonal) {
        seasonalSaleSuggestions.push({
          product,
          type: 'seasonal-sale',
          reason: 'Seasonal Special & On Sale',
        });
      } else if (product.onSale) {
        seasonalSaleSuggestions.push({
          product,
          type: 'sale',
          reason: product.badge || 'On Sale',
        });
      } else if (product.seasonal) {
        seasonalSaleSuggestions.push({
          product,
          type: 'seasonal',
          reason: 'In Season Now',
        });
      }
    }
  });

  // 3. Substitutes Recommendations
  // Derived from items currently in the list or viewed unavailable items
  const substituteSuggestions = [];
  const addedSubIds = new Set();

  currentShoppingList.forEach((listItem) => {
    const matchedProduct = PRODUCTS.find(
      (p) => p.id === listItem.productId || p.name.toLowerCase() === listItem.name.toLowerCase()
    );

    if (matchedProduct && matchedProduct.substituteIds && matchedProduct.substituteIds.length > 0) {
      matchedProduct.substituteIds.forEach((subId) => {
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

  // Also include substitutes for catalog items that are out-of-stock
  PRODUCTS.filter((p) => !p.available).forEach((outOfStockItem) => {
    (outOfStockItem.substituteIds || []).forEach((subId) => {
      const subProduct = PRODUCTS.find((p) => p.id === subId);
      if (subProduct && !isAlreadyInList(subProduct) && !addedSubIds.has(subProduct.id)) {
        addedSubIds.add(subProduct.id);
        substituteSuggestions.push({
          product: subProduct,
          type: 'substitute',
          reason: `Available alternative for ${outOfStockItem.name}`,
          sourceProduct: outOfStockItem,
        });
      }
    });
  });

  return {
    historySuggestions: historySuggestions.slice(0, 4),
    seasonalSaleSuggestions: seasonalSaleSuggestions.slice(0, 4),
    substituteSuggestions: substituteSuggestions.slice(0, 4),
  };
}
