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
 * Supports both options object: createSpeechRecognizer({ language, onStart, onInterim, onResult, onError, onEnd })
 * and string param: createSpeechRecognizer(language)
 * @param {Object|string} optionsOrLang
 * @returns {Object|null} Controller object with start/stop/abort methods
 */
export function createSpeechRecognizer(optionsOrLang = {}) {
  if (!isSpeechRecognitionSupported()) {
    const errorCallback = typeof optionsOrLang === 'object' ? optionsOrLang.onError : null;
    if (errorCallback) {
      errorCallback({
        type: 'unsupported',
        message: 'Voice recognition is not supported in this browser. Please use Google Chrome, Edge, or Safari.',
      });
    }
    return null;
  }

  const options = typeof optionsOrLang === 'string' ? { language: optionsOrLang } : (optionsOrLang || {});
  const language = options.language || 'en-US';

  const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = new SpeechRecognitionClass();

  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = language;
  recognition.maxAlternatives = 1;

  let finalTranscriptReceived = false;

  const controller = {
    onStart: options.onStart || null,
    onInterim: options.onInterim || null,
    onResult: options.onResult || null,
    onError: options.onError || null,
    onEnd: options.onEnd || null,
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
    recognition,
  };

  recognition.onstart = () => {
    finalTranscriptReceived = false;
    if (controller.onStart) controller.onStart();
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

    if (interimText && controller.onInterim) {
      controller.onInterim(interimText);
    }

    if (finalText) {
      finalTranscriptReceived = true;
      if (controller.onResult) {
        controller.onResult(finalText.trim());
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
        message = 'Microphone access was denied. Please allow microphone permissions in your browser address bar.';
        break;
      case 'no-speech':
        type = 'no-speech';
        message = 'No speech detected. Tap the mic and speak clearly.';
        break;
      case 'audio-capture':
        type = 'audio-capture';
        message = 'No microphone found or audio capture is unavailable.';
        break;
      case 'network':
        type = 'network';
        message = 'Network connection issue during speech recognition.';
        break;
      case 'bad-grammar':
      case 'language-not-supported':
        type = 'language-unsupported';
        message = `Speech recognition in "${language}" is not available in your browser.`;
        break;
      case 'aborted':
        type = 'aborted';
        message = '';
        break;
      default:
        message = `Voice error: ${event.error || 'Could not process audio'}`;
    }

    if (controller.onError) {
      controller.onError({ type, message });
    }
  };

  recognition.onend = () => {
    if (controller.onEnd) {
      controller.onEnd({ hadResult: finalTranscriptReceived });
    }
  };

  return controller;
}
