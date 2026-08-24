import { useState } from 'react';
import { loginUser, registerUser } from '../utils/auth.js';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      let user;
      if (mode === 'login') {
        user = loginUser({ email, password });
      } else {
        user = registerUser({ name, email, password });
      }
      setLoading(false);
      onAuthSuccess(user);
      onClose();
    } catch (err) {
      setLoading(false);
      setError(err.message || 'An error occurred. Please try again.');
    }
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setError(null);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="Close authentication window"
        >
          ✕
        </button>

        <div className="auth-modal-header">
          <span className="auth-icon-badge">🛒</span>
          <h2 className="auth-modal-title">
            {mode === 'login' ? 'Welcome Back to VoiceCart' : 'Create Your VoiceCart Account'}
          </h2>
          <p className="auth-modal-subtitle">
            {mode === 'login'
              ? 'Sign in to access your personal shopping history & saved lists.'
              : 'Sign up to keep track of your voice commands & purchase history.'}
          </p>
        </div>

        {/* Tab switch */}
        <div className="auth-tab-row">
          <button
            type="button"
            className={`auth-tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Login
          </button>
          <button
            type="button"
            className={`auth-tab-btn ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => switchMode('signup')}
          >
            Sign Up
          </button>
        </div>

        {error && <div className="auth-error-banner" role="alert">⚠️ {error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'signup' && (
            <div className="form-group">
              <label htmlFor="auth-name">Full Name</label>
              <input
                type="text"
                id="auth-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Morgan"
                className="checkout-input"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email Address</label>
            <input
              type="email"
              id="auth-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. alex@voicecart.in"
              className="checkout-input"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <input
              type="password"
              id="auth-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="checkout-input"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="checkout-primary-btn green-btn full-width-btn"
          >
            {loading
              ? 'Processing...'
              : mode === 'login'
              ? 'Sign In to VoiceCart →'
              : 'Create Account →'}
          </button>
        </form>

        <div className="auth-demo-hint">
          <span>💡 Demo Login: <strong>alex@voicecart.in</strong> / <strong>password123</strong></span>
        </div>
      </div>
    </div>
  );
}
