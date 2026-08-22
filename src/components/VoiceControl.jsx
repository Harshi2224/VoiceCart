
export default function VoiceControl({
  voiceState, // 'idle' | 'listening' | 'processing' | 'success' | 'error'
  transcript,
  isListening,
  onToggleListen,
  isSupported,
}) {
  const getStatusLabel = () => {
    switch (voiceState) {
      case 'listening':
        return 'Listening... Speak now';
      case 'processing':
        return 'Processing your command...';
      case 'success':
        return 'Command recognized!';
      case 'error':
        return 'Recognition error — tap to retry';
      case 'idle':
      default:
        return 'Tap microphone to speak';
    }
  };

  return (
    <section className="voice-control-card" aria-label="Voice Control Panel">
      <div className="voice-visualizer-container">
        {/* Animated concentric rings during listening */}
        {isListening && (
          <>
            <div className="pulse-ring ring-1" aria-hidden="true" />
            <div className="pulse-ring ring-2" aria-hidden="true" />
            <div className="pulse-ring ring-3" aria-hidden="true" />
          </>
        )}

        <button
          type="button"
          id="main-voice-mic-button"
          onClick={onToggleListen}
          disabled={!isSupported}
          className={`voice-mic-button state-${voiceState} ${isListening ? 'is-active' : ''}`}
          aria-label={isListening ? 'Stop listening' : 'Start voice command listening'}
          title={isListening ? 'Stop listening' : 'Start voice command'}
        >
          <div className="mic-icon-inner">
            {voiceState === 'listening' ? (
              <span className="mic-icon animate-pulse" aria-hidden="true">🎙️</span>
            ) : voiceState === 'processing' ? (
              <span className="mic-icon animate-spin" aria-hidden="true">⏳</span>
            ) : voiceState === 'success' ? (
              <span className="mic-icon" aria-hidden="true">✅</span>
            ) : voiceState === 'error' ? (
              <span className="mic-icon" aria-hidden="true">⚠️</span>
            ) : (
              <span className="mic-icon" aria-hidden="true">🎙️</span>
            )}
          </div>
        </button>
      </div>

      <div className="voice-status-wrapper">
        <div className={`status-pill pill-${voiceState}`}>
          <span className="status-dot" aria-hidden="true" />
          <span className="status-text">{getStatusLabel()}</span>
        </div>

        {/* Live / Final Transcript Display */}
        {transcript ? (
          <div className="transcript-box" role="region" aria-live="polite" aria-label="Recognized transcript">
            <span className="transcript-label">Transcript:</span>
            <p className="transcript-text">"{transcript}"</p>
          </div>
        ) : (
          <p className="voice-hint">
            Try: <span className="hint-example">"Add 2 bottles of water"</span> &bull; <span className="hint-example">"Find toothpaste under $5"</span> &bull; <span className="hint-example">"Delete milk"</span>
          </p>
        )}
      </div>
    </section>
  );
}
