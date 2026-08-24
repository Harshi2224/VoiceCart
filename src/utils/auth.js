/**
 * LocalStorage-based User Authentication System for VoiceCart.
 * Supports User Signup, Login, Logout, and Session Persistence.
 */

const STORAGE_KEYS = {
  USERS: 'voicecart_users_v1',
  CURRENT_USER: 'voicecart_current_user_v1',
};

// Default seed demo user if none exists
const DEFAULT_DEMO_USER = {
  id: 'user-demo-1',
  name: 'Alex Morgan',
  email: 'alex@voicecart.in',
  createdAt: Date.now(),
};

/**
 * Read registered users list from localStorage
 */
export function getStoredUsers() {
  try {
    if (typeof localStorage === 'undefined') return [DEFAULT_DEMO_USER];
    const raw = localStorage.getItem(STORAGE_KEYS.USERS);
    if (!raw) {
      const initialUsers = [
        {
          id: 'user-demo-1',
          name: 'Alex Morgan',
          email: 'alex@voicecart.in',
          password: 'password123',
          createdAt: Date.now(),
        },
      ];
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(initialUsers));
      return initialUsers;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Failed to read users from localStorage:', err);
    return [DEFAULT_DEMO_USER];
  }
}

/**
 * Get active user session
 */
export function getCurrentUser() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Register a new user account
 */
export function registerUser({ name, email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();

  if (!cleanName) {
    throw new Error('Please enter your full name');
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address');
  }
  if (!password || password.length < 4) {
    throw new Error('Password must be at least 4 characters long');
  }

  const users = getStoredUsers();
  const existingUser = users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (existingUser) {
    throw new Error('An account with this email already exists. Please log in instead.');
  }

  const newUser = {
    id: `user-${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    password: password,
    createdAt: Date.now(),
  };

  const updatedUsers = [...users, newUser];
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));

  // Auto-login session (without password field in active session)
  const sessionUser = { id: newUser.id, name: newUser.name, email: newUser.email };
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(sessionUser));

  return sessionUser;
}

/**
 * Login user
 */
export function loginUser({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Please enter your email address');
  }
  if (!password) {
    throw new Error('Please enter your password');
  }

  const users = getStoredUsers();
  const matchedUser = users.find(
    (u) => u.email.toLowerCase() === cleanEmail && u.password === password
  );

  if (!matchedUser) {
    throw new Error('Invalid email or password. Please try again.');
  }

  const sessionUser = { id: matchedUser.id, name: matchedUser.name, email: matchedUser.email };
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(sessionUser));
  return sessionUser;
}

/**
 * Logout current active user
 */
export function logoutUser() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  } catch (err) {
    console.warn('Error clearing user session:', err);
  }
}
