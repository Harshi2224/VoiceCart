import { SUPPORTED_LANGUAGES } from '../utils/speechRecognition.js';

export default function Header({
  selectedLanguage,
  onLanguageChange,
  totalItemsCount,
  totalEstimatedPrice,
  isSpeechSupported,
  currentUser,
  onOpenAuthModal,
  onLogout,
  onOpenHistory,
}) {
  return (
    <header className="app-header">
      <div className="header-container">
        <div className="brand-section">
          <div className="brand-icon-wrapper" aria-hidden="true">
            <span className="brand-icon">🎙️</span>
          </div>
          <div>
            <h1 className="brand-title">VoiceCart</h1>
            <p className="brand-subtitle">Smart Grocery Shopping</p>
          </div>
        </div>

        <div className="header-controls">
          {/* Language Selector */}
          <div className="language-selector-wrapper">
            <label htmlFor="language-select" className="sr-only">
              Select Recognition Language
            </label>
            <div className="custom-select-container">
              <span className="select-globe" aria-hidden="true">🌐</span>
              <select
                id="language-select"
                value={selectedLanguage}
                onChange={(e) => onLanguageChange(e.target.value)}
                className="language-select"
                aria-label="Select speech recognition language"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag} {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* User Auth & History Controls */}
          {currentUser ? (
            <div className="user-nav-badge">
              <span className="user-welcome-text" title={currentUser.email}>
                👤 <strong>{currentUser.name}</strong>
              </span>
              <button
                type="button"
                onClick={onOpenHistory}
                className="user-nav-btn history-nav-btn"
                title="View your activity history"
              >
                📜 History
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="user-nav-btn logout-nav-btn"
                title="Sign out of your account"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="auth-trigger-btn"
            >
              🔑 Login / Sign Up
            </button>
          )}

          {/* Cart summary badge */}
          <div className="cart-summary-badge" title="Total items in list">
            <span className="cart-badge-icon" aria-hidden="true">🛒</span>
            <span className="cart-badge-count">{totalItemsCount}</span>
            <span className="cart-badge-total">₹{totalEstimatedPrice.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {!isSpeechSupported && (
        <div className="unsupported-banner" role="alert">
          <span>⚠️ Native voice recognition is not supported in this browser. You can type commands below!</span>
        </div>
      )}
    </header>
  );
}
