import { getProductSubstitutes } from '../utils/searchFilter.js';

export default function ProductCard({
  product,
  onAddToCart,
  onAddSubstitute,
  isInList,
}) {
  const substitutes = !product.available ? getProductSubstitutes(product.id) : [];

  return (
    <div className={`product-card prod-cat-${(product.category || 'general').toLowerCase().replace(/[^a-z0-9]/g, '')} ${!product.available ? 'product-card-unavailable' : ''}`}>
      <div className="product-card-media-wrapper">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="product-card-img"
            loading="lazy"
            onError={(e) => {
              e.target.style.display = 'none';
              const fallback = e.target.parentElement.querySelector('.product-emoji-fallback');
              if (fallback) fallback.style.display = 'flex';
            }}
          />
        ) : null}
        <span
          className="product-emoji-fallback"
          aria-hidden="true"
          style={{ display: product.imageUrl ? 'none' : 'flex' }}
        >
          {product.image || '📦'}
        </span>

        <div className="product-badges-group">
          {product.onSale && (
            <span className="product-badge badge-sale">Sale</span>
          )}
          {product.seasonal && (
            <span className="product-badge badge-seasonal">Seasonal</span>
          )}
          {!product.available && (
            <span className="product-badge badge-out-of-stock">Out of Stock</span>
          )}
        </div>
      </div>

      <div className="product-card-body">
        <h4 className="product-title">{product.name}</h4>
        <p className="product-brand-size">
          <span className="product-brand">{product.brand}</span> &bull;{' '}
          <span className="product-size">{product.size}</span>
        </p>
        <div className="product-category-row">
          <span className="product-category-label">{product.category}</span>
          <span className="product-price-tag">${Number(product.price).toFixed(2)}</span>
        </div>
      </div>

      <div className="product-card-actions">
        {product.available ? (
          <button
            type="button"
            onClick={() => onAddToCart(product)}
            className={`product-add-btn ${isInList ? 'btn-already-in-list' : ''}`}
            aria-label={`Add ${product.name} to list`}
          >
            {isInList ? '✓ In List (Add +1)' : '+ Add to List'}
          </button>
        ) : (
          <div className="unavailable-action-box">
            <span className="out-of-stock-note">Currently Unavailable</span>
            {substitutes.length > 0 && (
              <button
                type="button"
                onClick={() => onAddSubstitute && onAddSubstitute(substitutes[0])}
                className="add-substitute-btn"
                aria-label={`Add substitute ${substitutes[0].name}`}
              >
                + Add Substitute ({substitutes[0].name})
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
