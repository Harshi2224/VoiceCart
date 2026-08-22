/**
 * Catalog Search & Filtering Engine
 * Filters the product catalog based on text queries, brand, price constraints, size, and category.
 */

import { PRODUCTS } from '../data/products.js';

/**
 * Filter catalog products based on parsed criteria.
 * @param {Object} criteria
 * @param {string} [criteria.query] - Search terms
 * @param {string} [criteria.brand] - Brand filter
 * @param {number} [criteria.minPrice] - Minimum price
 * @param {number} [criteria.maxPrice] - Maximum price
 * @param {string} [criteria.category] - Category filter
 * @param {string} [criteria.size] - Specific size constraint
 * @param {boolean} [criteria.onlyAvailable] - Whether to exclude out of stock items
 * @returns {Array} List of matched products
 */
export function filterProducts(criteria = {}) {
  const {
    query = '',
    brand = '',
    minPrice = null,
    maxPrice = null,
    category = '',
    size = '',
    onlyAvailable = false,
  } = criteria;

  const normalizedQuery = (query || '').toLowerCase().trim();
  const normalizedBrand = (brand || '').toLowerCase().trim();
  const normalizedCategory = (category || '').toLowerCase().trim();
  const normalizedSize = (size || '').toLowerCase().trim();

  // If query is present, tokenize into keywords
  const queryTokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

  return PRODUCTS.filter((product) => {
    // 1. Availability filter
    if (onlyAvailable && !product.available) {
      return false;
    }

    // 2. Category filter
    if (normalizedCategory && product.category.toLowerCase() !== normalizedCategory) {
      return false;
    }

    // 3. Brand filter
    if (normalizedBrand) {
      const matchBrand = product.brand.toLowerCase().includes(normalizedBrand);
      if (!matchBrand) return false;
    }

    // 4. Min Price filter
    if (minPrice !== null && !isNaN(minPrice)) {
      if (product.price < Number(minPrice)) return false;
    }

    // 5. Max Price filter
    if (maxPrice !== null && !isNaN(maxPrice)) {
      if (product.price > Number(maxPrice)) return false;
    }

    // 6. Size filter
    if (normalizedSize) {
      const productSize = (product.size || '').toLowerCase();
      const productUnit = (product.unit || '').toLowerCase();
      if (!productSize.includes(normalizedSize) && !productUnit.includes(normalizedSize)) {
        return false;
      }
    }

    // 7. General keyword / token matching across name, brand, category, keywords
    if (queryTokens.length > 0) {
      const searchableBlob = [
        product.name,
        product.brand,
        product.category,
        product.size,
        ...(product.keywords || []),
      ]
        .join(' ')
        .toLowerCase();

      // Check if all or most tokens match
      const allTokensMatch = queryTokens.every((token) => searchableBlob.includes(token));
      const someTokensMatch = queryTokens.some((token) => searchableBlob.includes(token));

      // If strict match fails, check if at least half of the tokens match
      if (!allTokensMatch && !someTokensMatch) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Find exact or best product match for an item name string
 * @param {string} itemName
 * @returns {Object|null}
 */
export function findBestProductMatch(itemName) {
  if (!itemName) return null;
  const clean = itemName.toLowerCase().trim();

  // 1. Exact match on name
  const exact = PRODUCTS.find((p) => p.name.toLowerCase() === clean);
  if (exact) return exact;

  // 2. Keyword exact match
  const keywordMatch = PRODUCTS.find((p) =>
    p.keywords?.some((k) => k.toLowerCase() === clean)
  );
  if (keywordMatch) return keywordMatch;

  // 3. Substring match
  const partial = PRODUCTS.find(
    (p) =>
      p.name.toLowerCase().includes(clean) ||
      clean.includes(p.name.toLowerCase()) ||
      p.keywords?.some((k) => clean.includes(k.toLowerCase()) || k.toLowerCase().includes(clean))
  );
  if (partial) return partial;

  return null;
}

/**
 * Get product substitutes
 * @param {string} productId
 * @returns {Array}
 */
export function getProductSubstitutes(productId) {
  const product = PRODUCTS.find((p) => p.id === productId);
  if (!product || !product.substituteIds || product.substituteIds.length === 0) {
    return [];
  }
  return PRODUCTS.filter((p) => product.substituteIds.includes(p.id));
}
