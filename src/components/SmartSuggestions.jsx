
export default function SmartSuggestions({ recommendations, onAddSuggestion }) {
  const {
    historySuggestions = [],
    seasonalSaleSuggestions = [],
    substituteSuggestions = [],
  } = recommendations || {};

  const totalSuggestions =
    historySuggestions.length +
    seasonalSaleSuggestions.length +
    substituteSuggestions.length;

  if (totalSuggestions === 0) return null;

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
            <h3 className="suggestion-category-title">From Your History & Regular Staples</h3>
          </div>
          <div className="suggestions-grid">
            {historySuggestions.map(({ product, reason }) => (
              <div key={`hist-${product.id}`} className="suggestion-card">
                <div className="suggestion-card-top">
                  <span className="suggestion-product-emoji" aria-hidden="true">
                    {product.image || '🛍️'}
                  </span>
                  <span className="suggestion-reason-tag tag-history">{reason}</span>
                </div>
                <div className="suggestion-info">
                  <h4 className="suggestion-product-name">{product.name}</h4>
                  <p className="suggestion-product-meta">
                    {product.brand} &bull; {product.size}
                  </p>
                  <span className="suggestion-product-price">
                    ${Number(product.price).toFixed(2)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onAddSuggestion(product)}
                  className="suggestion-add-btn"
                  aria-label={`Add ${product.name} to shopping list`}
                >
                  + Add to List
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Seasonal & Sale Recommendations */}
      {seasonalSaleSuggestions.length > 0 && (
        <div className="suggestion-category-block">
          <div className="suggestion-category-header">
            <span className="suggestion-badge-icon">🏷️</span>
            <h3 className="suggestion-category-title">Seasonal Picks & Special Offers</h3>
          </div>
          <div className="suggestions-grid">
            {seasonalSaleSuggestions.map(({ product, reason }) => (
              <div key={`sale-${product.id}`} className="suggestion-card">
                <div className="suggestion-card-top">
                  <span className="suggestion-product-emoji" aria-hidden="true">
                    {product.image || '🛍️'}
                  </span>
                  <span className="suggestion-reason-tag tag-sale">{reason}</span>
                </div>
                <div className="suggestion-info">
                  <h4 className="suggestion-product-name">{product.name}</h4>
                  <p className="suggestion-product-meta">
                    {product.brand} &bull; {product.size}
                  </p>
                  <span className="suggestion-product-price">
                    ${Number(product.price).toFixed(2)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onAddSuggestion(product)}
                  className="suggestion-add-btn"
                  aria-label={`Add ${product.name} to shopping list`}
                >
                  + Add to List
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Substitutes Recommendations */}
      {substituteSuggestions.length > 0 && (
        <div className="suggestion-category-block">
          <div className="suggestion-category-header">
            <span className="suggestion-badge-icon">🌱</span>
            <h3 className="suggestion-category-title">Smart Substitutes & Alternatives</h3>
          </div>
          <div className="suggestions-grid">
            {substituteSuggestions.map(({ product, reason }) => (
              <div key={`sub-${product.id}`} className="suggestion-card">
                <div className="suggestion-card-top">
                  <span className="suggestion-product-emoji" aria-hidden="true">
                    {product.image || '🛍️'}
                  </span>
                  <span className="suggestion-reason-tag tag-substitute">{reason}</span>
                </div>
                <div className="suggestion-info">
                  <h4 className="suggestion-product-name">{product.name}</h4>
                  <p className="suggestion-product-meta">
                    {product.brand} &bull; {product.size}
                  </p>
                  <span className="suggestion-product-price">
                    ${Number(product.price).toFixed(2)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onAddSuggestion(product)}
                  className="suggestion-add-btn"
                  aria-label={`Add ${product.name} to shopping list`}
                >
                  + Add to List
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
