import { useState } from 'react';
import ShoppingItem from './ShoppingItem.jsx';

const CATEGORY_ICONS = {
  Produce: '🥬',
  Dairy: '🥛',
  Beverages: '🧃',
  Bakery: '🍞',
  Snacks: '🍿',
  Pantry: '🍚',
  'Personal Care': '🧼',
  Household: '🧹',
  General: '🛍️',
};

export default function ShoppingList({
  items = [],
  onIncrement,
  onDecrement,
  onRemove,
  onToggleCheck,
  onClearList,
}) {
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Group items by category
  const groupedItems = items.reduce((acc, item) => {
    const cat = item.category || 'General';
    if (!acc[cat]) {
      acc[cat] = [];
    }
    acc[cat].push(item);
    return acc;
  }, {});

  const totalQuantity = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  const totalCost = items.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
    0
  );
  const checkedCount = items.filter((item) => item.checked).length;

  return (
    <section className="shopping-list-section" aria-label="Shopping List">
      <div className="shopping-list-header">
        <div className="list-title-group">
          <h2 className="section-title">
            <span className="section-title-icon" aria-hidden="true">📋</span> My Shopping List
          </h2>
          <span className="list-count-badge">
            {items.length} {items.length === 1 ? 'item' : 'items'} ({totalQuantity} units)
          </span>
        </div>

        {items.length > 0 && (
          <div className="list-header-actions">
            {!showClearConfirm ? (
              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="clear-list-trigger-btn"
                aria-label="Clear all items"
              >
                Clear All
              </button>
            ) : (
              <div className="clear-confirm-group">
                <span className="clear-confirm-prompt">Clear entire list?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearList();
                    setShowClearConfirm(false);
                  }}
                  className="confirm-yes-btn"
                >
                  Yes, Clear
                </button>
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="confirm-no-btn"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="empty-list-card">
          <div className="empty-list-icon" aria-hidden="true">🛒</div>
          <h3 className="empty-list-title">Your shopping list is empty</h3>
          <p className="empty-list-description">
            Tap the microphone and say <span className="highlight-cmd">"Add milk"</span> or <span className="highlight-cmd">"Add 2 bottles of water"</span> to start building your list!
          </p>
          <div className="empty-suggestions-list">
            <span className="suggestion-pill">"I need apples"</span>
            <span className="suggestion-pill">"Buy 5 oranges"</span>
            <span className="suggestion-pill">"Add sourdough bread"</span>
          </div>
        </div>
      ) : (
        <div className="shopping-categories-container">
          {Object.entries(groupedItems).map(([category, catItems]) => (
            <div key={category} className="category-group-card">
              <div className="category-group-header">
                <span className="category-icon" aria-hidden="true">
                  {CATEGORY_ICONS[category] || '📦'}
                </span>
                <h3 className="category-name">{category}</h3>
                <span className="category-items-count">
                  {catItems.length} {catItems.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <ul className="category-items-list" role="list">
                {catItems.map((item) => (
                  <ShoppingItem
                    key={item.id}
                    item={item}
                    onIncrement={onIncrement}
                    onDecrement={onDecrement}
                    onRemove={onRemove}
                    onToggleCheck={onToggleCheck}
                  />
                ))}
              </ul>
            </div>
          ))}

          {/* List Footer Summary */}
          <div className="shopping-list-footer">
            <div className="footer-stat">
              <span className="footer-stat-label">Completed:</span>
              <span className="footer-stat-value">
                {checkedCount} / {items.length} items
              </span>
            </div>
            <div className="footer-stat total-stat">
              <span className="footer-stat-label">Estimated Total:</span>
              <span className="footer-total-cost">${totalCost.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
