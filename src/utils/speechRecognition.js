/**
 * Native Web Speech API integration wrapper.
 * Provides clean lifecycle controls, error normalization, and multi-language support.
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en-US', label: 'English (US)', flag: '🇺🇸' },
  { code: 'hi-IN', label: 'हिंदी (Hindi)', flag: '🇮🇳' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)', flag: '🇮🇳' },
];

/**
 * Check if the current browser environment supports the Web Speech API
 * @returns {boolean}
 */
export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/**
 * Create and configure a SpeechRecognition instance
 * @param {Object} options
 * @param {string} options.language - Language code (e.g. 'en-US', 'hi-IN', 'ta-IN')
 * @param {Function} options.onStart - Callback when microphone becomes active
 * @param {Function} options.onInterim - Callback for live interim transcript
 * @param {Function} options.onResult - Callback for final recognized text
 * @param {Function} options.onError - Callback for normalized error object
 * @param {Function} options.onEnd - Callback when recognition stops
 * @returns {Object|null} Controller object with start/stop methods
 */
export function createSpeechRecognizer({
  language = 'en-US',
  onStart,
  onInterim,
  onResult,
  onError,
  onEnd,
}) {
  if (!isSpeechRecognitionSupported()) {
    if (onError) {
      onError({
        type: 'unsupported',
        message: 'Voice recognition is not supported in this browser. You can type commands instead.',
      });
    }
    return null;
  }

  const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognitionClass();

  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = language;
  recognition.maxAlternatives = 1;

  let finalTranscriptReceived = false;

  recognition.onstart = () => {
    finalTranscriptReceived = false;
    if (onStart) onStart();
  };

  recognition.onresult = (event) => {
    let interimText = '';
    let finalText = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalText += transcript;
      } else {
        interimText += transcript;
      }
    }

    if (interimText && onInterim) {
      onInterim(interimText);
    }

    if (finalText) {
      finalTranscriptReceived = true;
      if (onResult) {
        onResult(finalText.trim());
      }
    }
  };

  recognition.onerror = (event) => {
    let message;
    let type = event.error || 'unknown';

    switch (event.error) {
      case 'not-allowed':
      case 'service-not-allowed':
        type = 'permission-denied';
        message = 'Microphone access was denied. Please allow microphone permissions in your browser.';
        break;
      case 'no-speech':
        type = 'no-speech';
        message = "No speech detected. Tap the mic and speak clearly.";
        break;
      case 'audio-capture':
        type = 'audio-capture';
        message = 'No microphone found or audio capture is unavailable.';
        break;
      case 'network':
        type = 'network';
        message = 'Network connection issue during voice recognition.';
        break;
      case 'bad-grammar':
      case 'language-not-supported':
        type = 'language-unsupported';
        message = `Speech recognition in "${language}" is not available in your browser.`;
        break;
      default:
        message = `Voice error: ${event.error || 'Could not process audio'}`;
    }

    if (onError) {
      onError({ type, message });
    }
  };

  recognition.onend = () => {
    if (onEnd) {
      onEnd({ hadResult: finalTranscriptReceived });
    }
  };

  return {
    start: () => {
      try {
        recognition.start();
      } catch (err) {
        console.warn('SpeechRecognition start error:', err);
      }
    },
    stop: () => {
      try {
        recognition.stop();
      } catch (err) {
        console.warn('SpeechRecognition stop error:', err);
      }
    },
    abort: () => {
      try {
        recognition.abort();
      } catch (err) {
        console.warn('SpeechRecognition abort error:', err);
      }
    },
  };
}
