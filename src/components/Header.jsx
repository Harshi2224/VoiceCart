import { SUPPORTED_LANGUAGES } from '../utils/speechRecognition.js';

export default function Header({
  selectedLanguage,
  onLanguageChange,
  totalItemsCount,
  totalEstimatedPrice,
  isSpeechSupported,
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
            <p className="brand-subtitle">Smart Voice Shopping Assistant</p>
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

          {/* Cart summary badge */}
          <div className="cart-summary-badge" title="Total items in list">
            <span className="cart-badge-icon" aria-hidden="true">🛒</span>
            <span className="cart-badge-count">{totalItemsCount}</span>
            <span className="cart-badge-total">${totalEstimatedPrice.toFixed(2)}</span>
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
