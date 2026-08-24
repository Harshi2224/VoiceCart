# VoiceCart — Voice Command Shopping Assistant

A lightweight, accessible, mobile-first Voice Shopping Assistant web application built with **React**, **Vite**, and the native browser **Web Speech API**. It supports deterministic natural-language command recognition, multilingual input (English, Hindi, Tamil), real-time visual feedback, smart recommendations (history, seasonal/sale, and substitutes), catalog search with price/brand filtering, and persistent offline storage.

---
## 🚀 Live Demo

👉 [VoiceCart — Live Application](https://voice-cart-xi.vercel.app/)

## Key Features

- 🎙️ **Native Voice Recognition**: Large accessible microphone button with live visual feedback (`idle`, `listening`, `processing`, `success`, `error`) and real-time interim transcript display.
- 💬 **Natural Language Parsing**: Deterministic local rule engine for `ADD`, `REMOVE`, `MODIFY`, `SEARCH`, and `CLEAR` intents with entity extraction (item names, quantities, units, brands, and price constraints).
- 🌐 **Multilingual Support**: Recognition and command phrase mappings for **English** (`en-US`), **Hindi** (`hi-IN`), and **Tamil** (`ta-IN`).
- 🛒 **Shopping List Management**: Category-grouped items (`Produce`, `Dairy`, `Beverages`, `Bakery`, `Snacks`, `Pantry`, `Personal Care`, `Household`), item check-off, inline quantity increment/decrement controls, item pricing, and clear list confirmation.
- ✨ **Smart Suggestions**:
  - **History & Restock**: Predictive replenishment suggestions based on purchase cadence and staples.
  - **Seasonal & On-Sale**: Real-time deals and seasonal produce picks.
  - **Product Substitutes**: Automatic alternatives when items are unavailable or for healthier options (e.g. Oat Milk for Whole Milk).
- 🔍 **Voice & Typed Catalog Search**: Search and filter by product name, brand (e.g., Colgate, Dove, Tropicana), size, price thresholds (e.g. "under $5"), and availability.
- ⌨️ **Universal Fallback**: Fast typed command bar with one-tap quick test chips for users without microphone access or on unsupported browsers.
- 💾 **Local Persistence**: Browser `localStorage` automatically saves shopping list items, purchase frequency history, user preferences, and recent commands.

---

## Tech Stack

- **Framework**: React 19 (Hooks, transitions, functional architecture)
- **Build Tool**: Vite 8
- **Styling**: Modern Vanilla CSS (CSS variables, dark glassmorphism, responsive grid/flexbox, keyframe pulse animations)
- **Speech Engine**: Browser-native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`)
- **Linting & Code Quality**: ESLint 10 + flat config + React Hooks rules

---

## Architecture & Project Structure

```
├── .gitignore
├── package.json
├── vite.config.js
├── eslint.config.js
├── index.html
├── test_suite.mjs              # Automated test runner
├── README.md                   # Complete documentation
├── APPROACH.md                 # Approach write-up (<= 200 words)
├── public/
│   └── favicon.svg             # Branded app icon
└── src/
    ├── main.jsx                # Application root entry
    ├── App.jsx                 # Central state orchestration & UI composition
    ├── index.css               # Design system & responsive layout styles
    ├── components/
    │   ├── Header.jsx          # App branding, language switcher, cart counter
    │   ├── VoiceControl.jsx    # Hero microphone button, animated ripples, transcript pill
    │   ├── CommandInput.jsx    # Fallback text input & clickable command chips
    │   ├── StatusBanner.jsx    # Confirmation alerts & error handling banners
    │   ├── ShoppingList.jsx    # Categorized list groups, clear action, empty state
    │   ├── ShoppingItem.jsx    # List item card with quantity controls & delete
    │   ├── SmartSuggestions.jsx# History, seasonal/sale, and substitute cards
    │   ├── SearchSection.jsx   # Catalog search bar, brand/price filters, results grid
    │   └── ProductCard.jsx     # Product card with stock badges & 1-tap add
    ├── data/
    │   ├── products.js         # Realistic static catalog (35 items, 8 categories)
    │   └── demoHistory.js      # Seed purchase history and user preferences
    └── utils/
        ├── commandParser.js    # Deterministic NLP parser (intents & entities)
        ├── speechRecognition.js# Web Speech API wrapper & lifecycle manager
        ├── recommendations.js  # Smart recommendations generator
        ├── searchFilter.js     # Catalog query & constraint filtering engine
        └── storage.js          # LocalStorage persistence manager
```

---

## Getting Started

### Prerequisites

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- A modern browser supporting Web Speech API (e.g. Google Chrome, Microsoft Edge, Safari, Brave)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd <project-folder>

# Install dependencies (React, Vite, ESLint)
npm install
```

### Running Locally

```bash
# Start the local development server
npm run dev
```

Open `http://localhost:5173` (or the port indicated in your terminal) in your browser.

### Running Automated Tests

```bash
# Run the 67-case test suite validating parsing, search, and recommendations
node test_suite.mjs
```

### Linting & Build

```bash
# Check code style with ESLint
npm run lint

# Build production bundle
npm run build
```

---

## How Voice Recognition Works

1. **Microphone Activation**: When the user clicks the microphone button, `createSpeechRecognizer` instantiates the browser's native `webkitSpeechRecognition` or `SpeechRecognition` object configured for the selected language.
2. **Interim Feedback**: As the user speaks, interim speech results are rendered in real time in the transcript pill.
3. **Deterministic Command Parsing**: On speech finalization, the transcript is passed to `parseCommand`, which:
   - Strips filler/politeness words.
   - Identifies intent (`ADD`, `REMOVE`, `MODIFY`, `SEARCH`, `CLEAR`).
   - Extracts quantities (numeric or word-based), units (bottles, litres, kg, packs, etc.), brands, and price constraints.
   - Fuzzy matches item names against catalog products and multilingual keywords.
4. **State Update & Confirmation**: Updates the reactive shopping list state, records the purchase in persistent history for future recommendations, and presents immediate visual confirmation.

---

## Supported Voice Command Examples

| Intent | Example Spoken / Typed Phrases | Action Performed |
|---|---|---|
| **ADD** | "Add milk"<br>"I need apples"<br>"I want to buy bananas"<br>"Add 2 bottles of water"<br>"Buy 5 oranges"<br>"दूध जोड़ें"<br>"பால் சேர்" | Adds item to category with specified quantity and unit. |
| **REMOVE** | "Remove milk from my list"<br>"Delete apples"<br>"Take bread off my list"<br>"दूध हटाएं"<br>"பாலை நீக்கு" | Removes matching item from shopping list. |
| **MODIFY** | "Change milk quantity to 3"<br>"Make oranges 6"<br>"Update water to 4 bottles"<br>"दूध की मात्रा 3 करें" | Adjusts quantity of existing item. |
| **SEARCH** | "Find me organic apples"<br>"Find toothpaste under 5 dollars"<br>"Show Colgate under 100"<br>"Find 1 litre milk"<br>"Find Dove soap between 50 and 150" | Filters catalog by name, brand, size, and price range. |
| **CLEAR** | "Clear all"<br>"Clear shopping list"<br>"लिस्ट साफ करें" | Clears all list items with confirmation. |

---

## Browser Support & Limitations

- **Speech Recognition Support**: Native Web Speech API is supported in Chromium-based browsers (Chrome, Edge, Brave, Opera) and Safari.
- **Graceful Fallback**: In browsers without native speech recognition (or when microphone permission is denied), the app displays a helpful warning banner and enables the full typed command input bar and quick-action chips.
- **Offline / Local**: All parsing, recommendations, and search operations run 100% locally in the browser with zero external API calls or network latencies.

---

## Static Hosting Deployment

The project produces standard static HTML/CSS/JS artifacts:

```bash
npm run build
```

The output `dist/` directory can be directly deployed to any static host:
- **Vercel**: Import repository -> Framework: Vite -> Build: `npm run build` -> Output: `dist`.
- **Netlify**: Publish directory `dist` with build command `npm run build`.
- **GitHub Pages**: Deploy `dist/` folder via GitHub Actions.

---

## Zero Secrets / API Key Compliance

This project requires **NO** API keys, environment variables (`.env`), database servers, or paid cloud services. Everything runs reliably on vanilla browser standards.
