/**
 * LocalStorage wrapper with safe JSON serialization, error boundaries,
 * and first-run demo seed population.
 */

import { INITIAL_SHOPPING_HISTORY, INITIAL_PREFERENCES, INITIAL_RECENT_COMMANDS } from '../data/demoHistory.js';
import { PRODUCTS } from '../data/products.js';

const STORAGE_KEYS = {
  SHOPPING_LIST: 'voice_assistant_shopping_list_v1',
  SHOPPING_HISTORY: 'voice_assistant_history_v1',
  PREFERENCES: 'voice_assistant_prefs_v1',
  RECENT_COMMANDS: 'voice_assistant_commands_v1',
  INITIALIZED: 'voice_assistant_seed_done_v1',
};

// Initial starter shopping list item to demo the UI immediately on fresh run
const INITIAL_STARTER_LIST = [
  {
    id: 'item-init-1',
    productId: 'prod-8',
    name: 'Whole Milk 1L',
    category: 'Dairy',
    quantity: 1,
    unit: 'litre',
    price: 3.49,
    image: '🥛',
    checked: false,
    addedAt: Date.now(),
  },
  {
    id: 'item-init-2',
    productId: 'prod-1',
    name: 'Organic Apples',
    category: 'Produce',
    quantity: 2,
    unit: 'kg',
    price: 4.99,
    image: '🍎',
    checked: false,
    addedAt: Date.now(),
  },
];

export function getStoredShoppingList() {
  try {
    if (typeof localStorage === 'undefined') return INITIAL_STARTER_LIST;
    const raw = localStorage.getItem(STORAGE_KEYS.SHOPPING_LIST);
    if (!raw) {
      // First run seed
      saveStoredShoppingList(INITIAL_STARTER_LIST);
      return INITIAL_STARTER_LIST;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not read shopping list from localStorage, using fallback', err);
    return INITIAL_STARTER_LIST;
  }
}

export function saveStoredShoppingList(items) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.SHOPPING_LIST, JSON.stringify(items));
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
