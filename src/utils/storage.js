/**
 * LocalStorage wrapper with safe JSON serialization, error boundaries,
 * and versioned storage migration for clean shopping-list initialization.
 */

import { INITIAL_SHOPPING_HISTORY, INITIAL_PREFERENCES, INITIAL_RECENT_COMMANDS } from '../data/demoHistory.js';
import { PRODUCTS } from '../data/products.js';

export const CURRENT_STORAGE_VERSION = '2';
export const VERSION_KEY = 'voicecart_storage_version';

export const STORAGE_KEYS = {
  SHOPPING_LIST: 'voicecart_shopping_list_v2',
  SHOPPING_HISTORY: 'voice_assistant_history_v1',
  PREFERENCES: 'voice_assistant_prefs_v1',
  RECENT_COMMANDS: 'voice_assistant_commands_v1',
};

// Legacy keys from earlier versions containing hardcoded starter carts
const LEGACY_SHOPPING_KEYS = [
  'voice_assistant_shopping_list_v1',
  'voice_assistant_seed_done_v1',
  'voicecart_shopping_list_v1',
];

/**
 * One-time storage migration routine.
 * On first launch of version 2, clears legacy seeded shopping-list items from previous
 * builds, initializes clean [] shopping list, and sets the version flag.
 * Leaves authentication, user accounts, activity history, and preferences intact.
 */
export function runStorageMigration() {
  if (typeof localStorage === 'undefined') return;
  try {
    const storedVersion = localStorage.getItem(VERSION_KEY);
    if (storedVersion !== CURRENT_STORAGE_VERSION) {
      // Clear old legacy shopping cart data
      LEGACY_SHOPPING_KEYS.forEach((key) => {
        localStorage.removeItem(key);
      });

      // Initialize the new version shopping list as empty []
      localStorage.setItem(STORAGE_KEYS.SHOPPING_LIST, JSON.stringify([]));

      // Mark migration as completed
      localStorage.setItem(VERSION_KEY, CURRENT_STORAGE_VERSION);
    }
  } catch (err) {
    console.warn('Storage migration error:', err);
  }
}

// Execute migration check on module evaluation
runStorageMigration();

/**
 * Retrieve current shopping list from localStorage.
 * Always starts with an empty list ([]) on fresh session/first launch.
 */
export function getStoredShoppingList() {
  try {
    if (typeof localStorage === 'undefined') return [];
    runStorageMigration();

    const raw = localStorage.getItem(STORAGE_KEYS.SHOPPING_LIST);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed;
  } catch (err) {
    console.warn('Could not read shopping list from localStorage', err);
    return [];
  }
}

/**
 * Save current shopping list to localStorage.
 */
export function saveStoredShoppingList(items) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.SHOPPING_LIST, JSON.stringify(items || []));
  } catch (err) {
    console.warn('Could not save shopping list to localStorage', err);
  }
}

export function getStoredHistory() {
  try {
    if (typeof localStorage === 'undefined') return INITIAL_SHOPPING_HISTORY;
    const raw = localStorage.getItem(STORAGE_KEYS.SHOPPING_HISTORY);
    if (!raw) {
      saveStoredHistory(INITIAL_SHOPPING_HISTORY);
      return INITIAL_SHOPPING_HISTORY;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not read history from localStorage', err);
    return INITIAL_SHOPPING_HISTORY;
  }
}

export function saveStoredHistory(history) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.SHOPPING_HISTORY, JSON.stringify(history));
  } catch (err) {
    console.warn('Could not save history to localStorage', err);
  }
}

export function recordPurchaseInHistory(productOrName) {
  try {
    const current = getStoredHistory();
    const existingIndex = current.findIndex(
      (h) => (h.productId && h.productId === productOrName.productId) || h.name.toLowerCase() === (productOrName.name || productOrName).toLowerCase()
    );

    let updated;
    if (existingIndex >= 0) {
      updated = [...current];
      updated[existingIndex] = {
        ...updated[existingIndex],
        frequency: (updated[existingIndex].frequency || 1) + 1,
        lastPurchasedDaysAgo: 0,
        lastPurchasedAt: Date.now(),
      };
    } else {
      const match = PRODUCTS.find(p => p.name.toLowerCase() === (productOrName.name || productOrName).toLowerCase());
      updated = [
        ...current,
        {
          productId: match?.id || null,
          name: match?.name || productOrName.name || productOrName,
          category: match?.category || productOrName.category || 'General',
          frequency: 1,
          lastPurchasedDaysAgo: 0,
          lastPurchasedAt: Date.now(),
          reason: 'Added recently',
        },
      ];
    }
    saveStoredHistory(updated);
    return updated;
  } catch (err) {
    console.warn('Could not record purchase history', err);
    return [];
  }
}

export function getStoredPreferences() {
  try {
    if (typeof localStorage === 'undefined') return INITIAL_PREFERENCES;
    const raw = localStorage.getItem(STORAGE_KEYS.PREFERENCES);
    if (!raw) {
      saveStoredPreferences(INITIAL_PREFERENCES);
      return INITIAL_PREFERENCES;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_PREFERENCES;
  }
}

export function saveStoredPreferences(prefs) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.PREFERENCES, JSON.stringify(prefs));
  } catch (err) {
    console.warn('Could not save preferences', err);
  }
}

export function getRecentCommands() {
  try {
    if (typeof localStorage === 'undefined') return INITIAL_RECENT_COMMANDS;
    const raw = localStorage.getItem(STORAGE_KEYS.RECENT_COMMANDS);
    if (!raw) {
      saveRecentCommands(INITIAL_RECENT_COMMANDS);
      return INITIAL_RECENT_COMMANDS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_RECENT_COMMANDS;
  }
}

export function saveRecentCommands(commands) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.RECENT_COMMANDS, JSON.stringify(commands.slice(0, 20)));
  } catch (err) {
    console.warn('Could not save recent commands', err);
  }
}
