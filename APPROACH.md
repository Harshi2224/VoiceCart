# Approach Write-Up

The Voice Command Shopping Assistant is built with a client-first, dependency-minimal architecture using React, Vite, and the browser-native Web Speech API. 

To ensure fast and deterministic interactions without cloud dependencies or API keys, natural-language commands are parsed using a modular rule engine that normalizes inputs, extracts intent (ADD, REMOVE, MODIFY, SEARCH, CLEAR), and isolates entities (quantities, units, brands, price constraints, and multilingual keywords in English, Hindi, and Tamil).

Shopping data, user purchase cadences, and preferences are persisted in browser localStorage. A tri-factor recommendation engine analyzes restock intervals, seasonal/sale metadata, and item availability to provide explainable suggestions (e.g. "Bought recently", "Alternative available") with one-tap additions.

The user experience is mobile-first, pairing a large, accessible microphone button featuring concentric soundwave animations with real-time interim transcripts, human-readable feedback toasts, and category-grouped lists. An integrated typed input and quick-command chips guarantee full functionality across unsupported browsers or restricted microphone environments. 

The application compiles to a static distribution deployable to Vercel or Netlify, verified with automated test suites and strict ESLint compliance.
