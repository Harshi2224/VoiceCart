import { useState, useEffect } from 'react';
import { getUserActivityHistory, clearUserActivityHistory } from '../utils/userHistory.js';

export default function UserHistoryModal({ isOpen, onClose, currentUser }) {
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [historyList, setHistoryList] = useState([]);

  // Refresh history list whenever modal opens or user changes
  useEffect(() => {
    if (isOpen && currentUser && currentUser.email) {
      setHistoryList(getUserActivityHistory(currentUser.email));
      setShowClearConfirm(false);
    }
  }, [isOpen, currentUser]);

  if (!isOpen || !currentUser) return null;

  const handleClear = () => {
    clearUserActivityHistory(currentUser.email);
    setHistoryList([]);
    setShowClearConfirm(false);
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    const date = new Date(ts);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const getActivityBadge = (type) => {
    switch (type) {
      case 'VOICE_COMMAND':
        return { icon: '🎙️', label: 'Voice Command', class: 'badge-voice' };
      case 'ADD_ITEM':
        return { icon: '🛒', label: 'Added Item', class: 'badge-add' };
      case 'REMOVE_ITEM':
        return { icon: '🗑️', label: 'Removed Item', class: 'badge-remove' };
      case 'QTY_CHANGE':
        return { icon: '🔢', label: 'Quantity Updated', class: 'badge-qty' };
      case 'CHECKOUT':
        return { icon: '💳', label: 'Placed Order', class: 'badge-checkout' };
      case 'CLEAR_LIST':
        return { icon: '🧹', label: 'Cleared List', class: 'badge-clear' };
      case 'SEARCH':
        return { icon: '🔎', label: 'Searched Catalog', class: 'badge-search' };
      default:
        return { icon: '📝', label: 'Activity', class: 'badge-default' };
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="history-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close history window"
        >
          ✕
        </button>

        <div className="history-modal-header">
          <div className="history-header-left">
            <span className="history-icon-badge">📜</span>
            <div>
              <h2 className="history-modal-title">Activity History</h2>
              <p className="history-modal-subtitle">
                Logged in as <strong>{currentUser.name}</strong> ({currentUser.email})
              </p>
            </div>
          </div>

          {historyList.length > 0 && (
            <div>
              {!showClearConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(true)}
                  className="clear-history-btn"
                >
                  Clear History
                </button>
              ) : (
                <div className="clear-confirm-pill">
                  <span>Clear all?</span>
                  <button type="button" onClick={handleClear} className="confirm-yes-btn">
                    Yes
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

        <div className="history-list-body">
          {historyList.length === 0 ? (
            <div className="empty-history-state">
              <span className="empty-history-icon">📜</span>
              <p className="empty-history-title">No history recorded yet</p>
              <p className="empty-history-desc">
                Speak commands or add items to your list to track your activity history here!
              </p>
            </div>
          ) : (
            <ul className="history-timeline-list">
              {historyList.map((item) => {
                const badge = getActivityBadge(item.type);
                return (
                  <li key={item.id} className="history-timeline-item">
                    <div className={`history-badge ${badge.class}`}>
                      <span>{badge.icon}</span>
                    </div>
                    <div className="history-item-content">
                      <div className="history-item-top">
                        <span className="history-action-text">{item.action}</span>
                        <span className="history-time">{formatTime(item.timestamp)}</span>
                      </div>
                      {item.details && <p className="history-item-details">{item.details}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
