export default function StatusBanner({ status, onDismiss }) {
  if (!status || !status.message) return null;

  const isError = status.type === 'error' || status.isError;

  return (
    <div
      className={`status-banner ${isError ? 'status-banner-error' : 'status-banner-success'}`}
      role="alert"
      aria-live="assertive"
    >
      <div className="status-banner-content">
        <span className="status-banner-icon" aria-hidden="true">
          {isError ? '⚠️' : '✅'}
        </span>
        <div className="status-banner-text-group">
          <p className="status-banner-message">{status.message}</p>
          {status.suggestion && (
            <p className="status-banner-suggestion">{status.suggestion}</p>
          )}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="status-banner-dismiss"
          aria-label="Dismiss feedback message"
        >
          ✕
        </button>
      )}
    </div>
  );
}
