import { useMemo } from 'react';

export default function SmartSuggestions({
  recommendations,
  historySuggestions: propHistorySuggestions,
  seasonalSaleSuggestions: propSeasonalSaleSuggestions,
  substituteSuggestions: propSubstituteSuggestions,
  onAddSuggestion,
  currentShoppingList = [],
  shoppingList = [],
}) {
  const activeShoppingList = currentShoppingList.length > 0 ? currentShoppingList : shoppingList;

  const historySuggestions =
    propHistorySuggestions || recommendations?.historySuggestions || [];
  const seasonalSaleSuggestions =
    propSeasonalSaleSuggestions || recommendations?.seasonalSaleSuggestions || [];
  const substituteSuggestions =
    propSubstituteSuggestions || recommendations?.substituteSuggestions || [];

  const listProductIds = useMemo(
    () => new Set(activeShoppingList.map((item) => item.productId).filter(Boolean)),
    [activeShoppingList]
  );

  const getTagClass = (reason) => {
    const r = (reason || '').toLowerCase();
    if (r.includes('frequent')) return 'tag-frequent';
    if (r.includes('recent') || r.includes('added')) return 'tag-recent';
    if (r.includes('staple') || r.includes('weekly')) return 'tag-staple';
    if (r.includes('restock') || r.includes('due')) return 'tag-restock';
    if (r.includes('season')) return 'tag-season';
    if (r.includes('sale') || r.includes('deal') || r.includes('off') || r.includes('discount')) return 'tag-sale';
    if (r.includes('pair') || r.includes('with')) return 'tag-frequent';
    return 'tag-default';
  };

  const renderCard = (product, reason, keyPrefix) => {
    if (!product) return null;
    const isInList = listProductIds.has(product.id);
    const tagClass = getTagClass(reason);

    return (
      <div key={`${keyPrefix}-${product.id}`} className="suggestion-card">
        <div className="suggestion-card-top">
          <div className="suggestion-media-box">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="suggestion-product-img"
                loading="lazy"
                onError={(e) => {
                  e.target.style.display = 'none';
                  const fallback = e.target.parentElement.querySelector('.suggestion-emoji-fallback');
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}
            <span
              className="suggestion-emoji-fallback"
              aria-hidden="true"
              style={{ display: product.imageUrl ? 'none' : 'flex' }}
            >
              {product.image || '🛍️'}
            </span>
          </div>
          <span className={`suggestion-reason-tag ${tagClass}`}>{reason}</span>
        </div>
        <div className="suggestion-info">
          <h4 className="suggestion-product-name">{product.name}</h4>
          <p className="suggestion-product-meta">
            {product.brand} &bull; {product.size}
          </p>
        </div>
        <div className="suggestion-card-bottom">
          <div className="suggestion-price-group">
            <span className="suggestion-product-price">
              ₹{Number(product.price).toFixed(2)}
            </span>
            {product.originalPrice && (
              <span className="suggestion-original-price">
                ₹{Number(product.originalPrice).toFixed(2)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onAddSuggestion(product)}
            className={`suggestion-add-btn ${tagClass}-btn ${isInList ? 'btn-in-list' : ''}`}
            aria-label={`Add ${product.name} to shopping list`}
          >
            {isInList ? '✓ In List' : '+ Add'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <section className="smart-suggestions-section" aria-label="Smart Recommendations">
      <div className="section-header-row">
        <h2 className="section-title">
          <span className="section-title-icon" aria-hidden="true">✨</span> Smart Suggestions
        </h2>
        <span className="suggestions-subtitle">Personalized recommendations for your basket</span>
      </div>

      {/* 1. History & Restock Recommendations */}
      {historySuggestions.length > 0 && (
        <div className="suggestion-category-block">
          <div className="suggestion-category-header">
            <span className="suggestion-badge-icon">🔄</span>
            <h3 className="suggestion-category-title">Picks based on your habits & staples</h3>
          </div>
          <div className="suggestions-grid">
            {historySuggestions.map(({ product, reason }) =>
              renderCard(product, reason, 'hist')
            )}
          </div>
        </div>
      )}

      {/* 2. Seasonal & Sale Recommendations */}
      {seasonalSaleSuggestions.length > 0 && (
        <div className="suggestion-category-block">
          <div className="suggestion-category-header">
            <span className="suggestion-badge-icon">🏷️</span>
            <h3 className="suggestion-category-title">Seasonal picks & special discounts</h3>
          </div>
          <div className="suggestions-grid">
            {seasonalSaleSuggestions.map(({ product, reason }) =>
              renderCard(product, reason, 'sale')
            )}
          </div>
        </div>
      )}

      {/* 3. Substitutes & Complementary Items */}
      {substituteSuggestions.length > 0 && (
        <div className="suggestion-category-block">
          <div className="suggestion-category-header">
            <span className="suggestion-badge-icon">🌱</span>
            <h3 className="suggestion-category-title">Pairs well with your cart</h3>
          </div>
          <div className="suggestions-grid">
            {substituteSuggestions.map(({ product, reason }) =>
              renderCard(product, reason, 'sub')
            )}
          </div>
        </div>
      )}
    </section>
  );
}
