/**
 * User Activity History System for VoiceCart.
 * Stores user-specific shopping actions, voice commands, and checkout events in localStorage.
 * Ensures strict multi-user data isolation.
 */

function getHistoryKey(userEmail) {
  const safeEmail = (userEmail || 'guest').toLowerCase().replace(/[^a-z0-9_@.]/g, '_');
  return `voicecart_user_history_${safeEmail}`;
}

/**
 * Fetch activity history for a specific user email
 */
export function getUserActivityHistory(userEmail) {
  try {
    if (!userEmail || typeof localStorage === 'undefined') return [];
    const key = getHistoryKey(userEmail);
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Failed to read user history:', err);
    return [];
  }
}

/**
 * Record a new activity entry for the active user
 * @param {string} userEmail
 * @param {Object} activity - { type, action, details, itemName, quantity }
 */
export function recordUserActivity(userEmail, activity) {
  if (!userEmail || typeof localStorage === 'undefined') return;
  try {
    const key = getHistoryKey(userEmail);
    const existing = getUserActivityHistory(userEmail);

    const entry = {
      id: `act-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: Date.now(),
      type: activity.type || 'GENERAL', // 'VOICE_COMMAND' | 'ADD_ITEM' | 'REMOVE_ITEM' | 'QTY_CHANGE' | 'CHECKOUT' | 'CLEAR_LIST'
      action: activity.action || 'Activity recorded',
      details: activity.details || '',
      itemName: activity.itemName || null,
      quantity: activity.quantity || null,
    };

    // Prepend new activity and cap at 100 entries
    const updated = [entry, ...existing].slice(0, 100);
    localStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.warn('Failed to save user activity:', err);
  }
}

/**
 * Clear history for a specific user
 */
export function clearUserActivityHistory(userEmail) {
  if (!userEmail || typeof localStorage === 'undefined') return;
  try {
    const key = getHistoryKey(userEmail);
    localStorage.removeItem(key);
  } catch (err) {
    console.warn('Failed to clear user activity history:', err);
  }
}
