import { useState, useMemo } from 'react';
import ProductCard from './ProductCard.jsx';
import { CATEGORIES } from '../data/products.js';
import { filterProducts } from '../utils/searchFilter.js';

export default function SearchSection({
  searchQuery,
  brandFilter,
  minPrice,
  maxPrice,
  onSearchChange,
  onResetSearch,
  onAddToCart,
  currentShoppingList = [],
}) {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Compute active price preset directly from current minPrice/maxPrice props
  const activePricePreset = useMemo(() => {
    if (maxPrice === 3) return 'under-3';
    if (maxPrice === 5) return 'under-5';
    if (maxPrice === 10) return 'under-10';
    if (maxPrice === 100) return 'under-100';
    if (!maxPrice && !minPrice) return 'all';
    return 'custom';
  }, [maxPrice, minPrice]);

  // Derived filtered products
  const searchResults = useMemo(() => {
    return filterProducts({
      query: searchQuery,
      brand: brandFilter,
      minPrice,
      maxPrice,
      category: selectedCategory,
      onlyAvailable,
    });
  }, [searchQuery, brandFilter, minPrice, maxPrice, selectedCategory, onlyAvailable]);

  const listProductIds = useMemo(
    () => new Set(currentShoppingList.map((item) => item.productId).filter(Boolean)),
    [currentShoppingList]
  );

  const handlePricePresetChange = (preset) => {
    if (preset === 'under-3') {
      onSearchChange({ maxPrice: 3, minPrice: null });
    } else if (preset === 'under-5') {
      onSearchChange({ maxPrice: 5, minPrice: null });
    } else if (preset === 'under-10') {
      onSearchChange({ maxPrice: 10, minPrice: null });
    } else if (preset === 'all') {
      onSearchChange({ maxPrice: null, minPrice: null });
    }
  };

  const isAnyFilterActive =
    Boolean(searchQuery) ||
    Boolean(brandFilter) ||
    minPrice !== null ||
    maxPrice !== null ||
    Boolean(selectedCategory) ||
    onlyAvailable;

  return (
    <section className="search-section" aria-label="Product Search and Catalog">
      <div className="search-header-row">
        <div className="search-title-group">
          <h2 className="section-title">
            <span className="section-title-icon" aria-hidden="true">🔍</span> Voice & Catalog Search
          </h2>
          <span className="search-results-counter">
            Showing {searchResults.length} {searchResults.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {isAnyFilterActive && (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('');
              setOnlyAvailable(false);
              onResetSearch();
            }}
            className="reset-search-btn"
          >
            Reset Filters ✕
          </button>
        )}
      </div>

      {/* Search Input Bar */}
      <div className="search-input-wrapper">
        <span className="search-field-icon" aria-hidden="true">🔎</span>
        <input
          type="text"
          id="catalog-search-input"
          value={searchQuery}
          onChange={(e) => onSearchChange({ query: e.target.value })}
          placeholder="Search by product name, brand, or keywords (e.g. 'Colgate', 'Apples', 'Milk')..."
          className="search-input-field"
          aria-label="Search catalog products"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange({ query: '' })}
            className="clear-search-text-btn"
            aria-label="Clear search text"
          >
            ✕
          </button>
        )}
      </div>

      {/* Filter Chips Bar */}
      <div className="filter-controls-bar">
        {/* Category Selector */}
        <div className="filter-group">
          <label htmlFor="category-filter" className="filter-label">
            Category:
          </label>
          <select
            id="category-filter"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="filter-select"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Price Presets */}
        <div className="filter-group price-presets-group">
          <span className="filter-label">Price:</span>
          <div className="price-pills">
            <button
              type="button"
              onClick={() => handlePricePresetChange('all')}
              className={`filter-pill ${activePricePreset === 'all' ? 'pill-active' : ''}`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => handlePricePresetChange('under-3')}
              className={`filter-pill ${activePricePreset === 'under-3' ? 'pill-active' : ''}`}
            >
              Under $3
            </button>
            <button
              type="button"
              onClick={() => handlePricePresetChange('under-5')}
              className={`filter-pill ${activePricePreset === 'under-5' ? 'pill-active' : ''}`}
            >
              Under $5
            </button>
            <button
              type="button"
              onClick={() => handlePricePresetChange('under-10')}
              className={`filter-pill ${activePricePreset === 'under-10' ? 'pill-active' : ''}`}
            >
              Under $10
            </button>
          </div>
        </div>

        {/* Brand constraint badge if active from voice */}
        {brandFilter && (
          <div className="active-brand-badge">
            <span>Brand: <strong>{brandFilter}</strong></span>
            <button
              type="button"
              onClick={() => onSearchChange({ brand: '' })}
              className="badge-remove-btn"
              aria-label="Remove brand filter"
            >
              ✕
            </button>
          </div>
        )}

        {/* In-Stock Toggle */}
        <label className="checkbox-filter-label">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
            className="filter-checkbox"
          />
          <span>In-Stock Only</span>
        </label>
      </div>

      {/* Products Grid */}
      {searchResults.length === 0 ? (
        <div className="search-empty-state">
          <span className="empty-search-icon" aria-hidden="true">🔎</span>
          <h4 className="empty-search-title">No products found</h4>
          <p className="empty-search-hint">
            Try adjusting your search keywords, price filters, or clearing constraints.
          </p>
        </div>
      ) : (
        <div className="products-grid">
          {searchResults.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={onAddToCart}
              onAddSubstitute={onAddToCart}
              isInList={listProductIds.has(product.id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
