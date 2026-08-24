
export default function ShoppingItem({
  item,
  onIncrement,
  onDecrement,
  onRemove,
  onToggleCheck,
}) {
  const itemTotal = (item.price || 0) * (item.quantity || 1);

  return (
    <li className={`shopping-item-card ${item.checked ? 'item-checked' : ''}`}>
      <div className="item-checkbox-col">
        <input
          type="checkbox"
          id={`check-${item.id}`}
          checked={Boolean(item.checked)}
          onChange={() => onToggleCheck(item.id)}
          className="item-checkbox"
          aria-label={`Mark ${item.name} as completed`}
        />
      </div>

      <div className="item-icon-wrapper" aria-hidden="true">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt=""
            className="item-thumbnail-img-tiny"
            onError={(e) => {
              e.target.style.display = 'none';
              const fallback = e.target.parentElement.querySelector('.item-emoji-tiny');
              if (fallback) fallback.style.display = 'inline-block';
            }}
          />
        ) : null}
        <span
          className="item-emoji-tiny"
          style={{ display: item.imageUrl ? 'none' : 'inline-block' }}
        >
          {item.image || '🛒'}
        </span>
      </div>

      <div className="item-details-col">
        <span className="item-name">{item.name}</span>
        <div className="item-meta">
          <span className="item-category-tag">{item.category}</span>
          {item.price && (
            <span className="item-unit-price">
              ₹{Number(item.price).toFixed(2)} / {item.unit || 'unit'}
            </span>
          )}
        </div>
      </div>

      <div className="item-quantity-controls">
        <button
          type="button"
          onClick={() => onDecrement(item.id)}
          className="qty-btn qty-btn-minus"
          aria-label={`Decrease quantity of ${item.name}`}
          title="Decrease quantity"
        >
          −
        </button>
        <span className="qty-value-badge" aria-label={`Current quantity: ${item.quantity}`}>
          {item.quantity} {item.unit ? <span className="qty-unit-label">{item.unit}</span> : ''}
        </span>
        <button
          type="button"
          onClick={() => onIncrement(item.id)}
          className="qty-btn qty-btn-plus"
          aria-label={`Increase quantity of ${item.name}`}
          title="Increase quantity"
        >
          +
        </button>
      </div>

      <div className="item-price-col">
        <span className="item-total-price">₹{itemTotal.toFixed(2)}</span>
      </div>

      <div className="item-actions-col">
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          className="item-remove-btn"
          aria-label={`Remove ${item.name} from list`}
          title="Remove item"
        >
          🗑️
        </button>
      </div>
    </li>
  );
}
