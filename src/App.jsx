import { useState, useEffect, useRef, useTransition } from 'react';
import Header from './components/Header.jsx';
import VoiceControl from './components/VoiceControl.jsx';
import StatusBanner from './components/StatusBanner.jsx';
import CommandInput from './components/CommandInput.jsx';
import ShoppingList from './components/ShoppingList.jsx';
import SmartSuggestions from './components/SmartSuggestions.jsx';
import SearchSection from './components/SearchSection.jsx';

import {
  getStoredShoppingList,
  saveStoredShoppingList,
  recordPurchaseInHistory,
  getStoredPreferences,
  saveStoredPreferences,
  getRecentCommands,
  saveRecentCommands,
} from './utils/storage.js';
import { parseCommand } from './utils/commandParser.js';
import {
  isSpeechRecognitionSupported,
  createSpeechRecognizer,
} from './utils/speechRecognition.js';
import { getSmartRecommendations } from './utils/recommendations.js';

export default function App() {
  // Shopping list state
  const [shoppingList, setShoppingList] = useState(() => getStoredShoppingList());

  // User preferences & language
  const [preferences, setPreferences] = useState(() => getStoredPreferences());
  const [selectedLanguage, setSelectedLanguage] = useState(
    preferences?.defaultLanguage || 'en-US'
  );

  // Voice recognition states
  const [voiceState, setVoiceState] = useState('idle'); // 'idle' | 'listening' | 'processing' | 'success' | 'error'
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const speechRecognizerRef = useRef(null);

  // Feedback banner state
  const [statusMessage, setStatusMessage] = useState(null);

  // Search and filter criteria
  const [searchCriteria, setSearchCriteria] = useState({
    query: '',
    brand: '',
    minPrice: null,
    maxPrice: null,
  });

  // Active view tab on mobile ('list' | 'suggestions' | 'search')
  const [activeMobileTab, setActiveMobileTab] = useState('list');

  // Active secondary panel tab on desktop ('suggestions' | 'search')
  const [activeDesktopTab, setActiveDesktopTab] = useState('search');

  // isPending transition helper
  const [, startTransition] = useTransition();

  const isSpeechSupported = isSpeechRecognitionSupported();

  // Save shopping list to localStorage whenever it changes
  useEffect(() => {
    saveStoredShoppingList(shoppingList);
  }, [shoppingList]);

  // Compute smart recommendations whenever shopping list updates
  const smartRecommendations = getSmartRecommendations(shoppingList);

  // Clean up speech recognition on unmount
  useEffect(() => {
    return () => {
      if (speechRecognizerRef.current) {
        speechRecognizerRef.current.abort();
      }
    };
  }, []);

  // Handle language change
  const handleLanguageChange = (newLang) => {
    setSelectedLanguage(newLang);
    const updatedPrefs = { ...preferences, defaultLanguage: newLang };
    setPreferences(updatedPrefs);
    saveStoredPreferences(updatedPrefs);

    if (isListening && speechRecognizerRef.current) {
      speechRecognizerRef.current.stop();
      setIsListening(false);
      setVoiceState('idle');
    }

    setStatusMessage({
      type: 'info',
      message: `Recognition language switched to ${newLang}`,
    });
  };

  /**
   * Central command execution handler.
   * Handles parsed ADD, REMOVE, MODIFY, SEARCH, CLEAR, and UNKNOWN intents.
   */
  const handleExecuteCommand = (rawText) => {
    if (!rawText || !rawText.trim()) return;

    setVoiceState('processing');
    setTranscript(rawText);

    // Record in recent commands history
    const recent = getRecentCommands();

    const parsed = parseCommand(rawText);

    switch (parsed.intent) {
      case 'ADD': {
        const itemQuantity = parsed.quantity || 1;
        const itemName = parsed.item;
        const matchedProduct = parsed.matchedProduct;

        setShoppingList((prev) => {
          // Check if item already exists in shopping list
          const existingIdx = prev.findIndex(
            (i) =>
              (matchedProduct && i.productId === matchedProduct.id) ||
              i.name.toLowerCase() === itemName.toLowerCase()
          );

          if (existingIdx >= 0) {
            const updated = [...prev];
            updated[existingIdx] = {
              ...updated[existingIdx],
              quantity: updated[existingIdx].quantity + itemQuantity,
              checked: false,
            };
            return updated;
          } else {
            const newItem = {
              id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
              productId: matchedProduct?.id || null,
              name: itemName,
              category: parsed.category || matchedProduct?.category || 'General',
              quantity: itemQuantity,
              unit: parsed.unit || matchedProduct?.unit || 'unit',
              price: matchedProduct ? matchedProduct.price : 2.99,
              image: matchedProduct?.image || '🛒',
              checked: false,
              addedAt: Date.now(),
            };
            return [newItem, ...prev];
          }
        });

        // Record into persistent purchase history
        recordPurchaseInHistory({
          productId: matchedProduct?.id || null,
          name: itemName,
          category: parsed.category || 'General',
        });

        saveRecentCommands([
          { id: `cmd-${Date.now()}`, text: rawText, intent: 'ADD', success: true, timestamp: Date.now() },
          ...recent,
        ]);

        setVoiceState('success');
        setStatusMessage({
          type: 'success',
          message: parsed.message || `Added ${itemQuantity} ${itemName} to your list`,
        });
        setActiveMobileTab('list');
        break;
      }

      case 'REMOVE': {
        const targetName = parsed.item.toLowerCase();
        let itemRemoved = false;
        let removedItemName = parsed.item;

        setShoppingList((prev) => {
          const index = prev.findIndex(
            (i) =>
              i.name.toLowerCase().includes(targetName) ||
              targetName.includes(i.name.toLowerCase()) ||
              (parsed.productId && i.productId === parsed.productId)
          );

          if (index >= 0) {
            itemRemoved = true;
            removedItemName = prev[index].name;
            return prev.filter((_, idx) => idx !== index);
          }
          return prev;
        });

        saveRecentCommands([
          { id: `cmd-${Date.now()}`, text: rawText, intent: 'REMOVE', success: itemRemoved, timestamp: Date.now() },
          ...recent,
        ]);

        if (itemRemoved) {
          setVoiceState('success');
          setStatusMessage({
            type: 'success',
            message: `Removed ${removedItemName} from your list`,
          });
        } else {
          setVoiceState('error');
          setStatusMessage({
            type: 'error',
            message: `"${parsed.item}" was not found in your shopping list.`,
            suggestion: "Check item spelling or say 'Add " + parsed.item + "' to add it.",
          });
        }
        break;
      }

      case 'MODIFY': {
        const targetName = parsed.item.toLowerCase();
        const newQty = parsed.quantity || 1;
        let itemModified = false;
        let modifiedItemName = parsed.item;

        setShoppingList((prev) => {
          const index = prev.findIndex(
            (i) =>
              i.name.toLowerCase().includes(targetName) ||
              targetName.includes(i.name.toLowerCase()) ||
              (parsed.productId && i.productId === parsed.productId)
          );

          if (index >= 0) {
            itemModified = true;
            modifiedItemName = prev[index].name;
            const updated = [...prev];
            updated[index] = {
              ...updated[index],
              quantity: newQty,
              unit: parsed.unit || updated[index].unit,
            };
            return updated;
          } else {
            // If item doesn't exist yet, add it with specified quantity
            const matchedProduct = parsed.matchedProduct;
            const newItem = {
              id: `item-${Date.now()}`,
              productId: matchedProduct?.id || null,
              name: parsed.item,
              category: parsed.category || 'General',
              quantity: newQty,
              unit: parsed.unit || matchedProduct?.unit || 'unit',
              price: matchedProduct ? matchedProduct.price : 2.99,
              image: matchedProduct?.image || '🛒',
              checked: false,
              addedAt: Date.now(),
            };
            itemModified = true;
            return [newItem, ...prev];
          }
        });

        saveRecentCommands([
          { id: `cmd-${Date.now()}`, text: rawText, intent: 'MODIFY', success: itemModified, timestamp: Date.now() },
          ...recent,
        ]);

        setVoiceState('success');
        setStatusMessage({
          type: 'success',
          message: `Changed ${modifiedItemName} quantity to ${newQty}`,
        });
        setActiveMobileTab('list');
        break;
      }

      case 'SEARCH': {
        startTransition(() => {
          setSearchCriteria({
            query: parsed.query || '',
            brand: parsed.brand || '',
            minPrice: parsed.minPrice,
            maxPrice: parsed.maxPrice,
          });
        });

        saveRecentCommands([
          { id: `cmd-${Date.now()}`, text: rawText, intent: 'SEARCH', success: true, timestamp: Date.now() },
          ...recent,
        ]);

        setVoiceState('success');
        const priceLabel = parsed.maxPrice ? ` under $${parsed.maxPrice}` : '';
        const brandLabel = parsed.brand ? ` ${parsed.brand}` : '';
        setStatusMessage({
          type: 'success',
          message: `Searching for${brandLabel} "${parsed.query}"${priceLabel}`,
        });

        setActiveMobileTab('search');
        setActiveDesktopTab('search');
        break;
      }

      case 'CLEAR': {
        setShoppingList([]);
        saveRecentCommands([
          { id: `cmd-${Date.now()}`, text: rawText, intent: 'CLEAR', success: true, timestamp: Date.now() },
          ...recent,
        ]);
        setVoiceState('success');
        setStatusMessage({
          type: 'info',
          message: 'Cleared all items from your shopping list.',
        });
        break;
      }

      case 'UNKNOWN':
      default: {
        setVoiceState('error');
        setStatusMessage({
          type: 'error',
          message: parsed.message || "I couldn't understand that command. Try 'Add milk'.",
          suggestion: parsed.suggestion || "Try saying: 'Add 2 bottles of water' or 'Buy 5 oranges'",
        });
        break;
      }
    }

    // Auto-revert success/error state to idle after 3.5s
    setTimeout(() => {
      setVoiceState((current) => (current === 'listening' ? current : 'idle'));
    }, 3500);
  };

  // Toggle microphone listening
  const handleToggleListen = () => {
    if (isListening) {
      if (speechRecognizerRef.current) {
        speechRecognizerRef.current.stop();
      }
      setIsListening(false);
      setVoiceState('idle');
      return;
    }

    if (!isSpeechSupported) {
      setStatusMessage({
        type: 'error',
        message: 'Voice recognition is not supported in this browser. You can type commands instead.',
      });
      return;
    }

    setTranscript('');
    setVoiceState('listening');
    setIsListening(true);
    setStatusMessage(null);

    speechRecognizerRef.current = createSpeechRecognizer({
      language: selectedLanguage,
      onStart: () => {
        setIsListening(true);
        setVoiceState('listening');
      },
      onInterim: (interimText) => {
        setTranscript(interimText);
      },
      onResult: (finalText) => {
        setTranscript(finalText);
        setIsListening(false);
        handleExecuteCommand(finalText);
      },
      onError: (err) => {
        setIsListening(false);
        setVoiceState('error');
        setStatusMessage({
          type: 'error',
          message: err.message,
          suggestion: err.type === 'permission-denied'
            ? 'For voice input, please allow microphone access in your browser.'
            : undefined,
        });
        setTimeout(() => {
          setVoiceState('idle');
        }, 4000);
      },
      onEnd: ({ hadResult }) => {
        setIsListening(false);
        if (!hadResult) {
          setVoiceState('idle');
        }
      },
    });

    if (speechRecognizerRef.current) {
      speechRecognizerRef.current.start();
    }
  };

  // Manual list item quantity modifiers
  const handleIncrement = (itemId) => {
    setShoppingList((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  const handleDecrement = (itemId) => {
    setShoppingList((prev) =>
      prev
        .map((item) => {
          if (item.id === itemId) {
            const nextQty = item.quantity - 1;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const handleRemove = (itemId) => {
    const item = shoppingList.find((i) => i.id === itemId);
    setShoppingList((prev) => prev.filter((i) => i.id !== itemId));
    if (item) {
      setStatusMessage({
        type: 'info',
        message: `Removed ${item.name} from list`,
      });
    }
  };

  const handleToggleCheck = (itemId) => {
    setShoppingList((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const handleClearList = () => {
    setShoppingList([]);
    setStatusMessage({
      type: 'info',
      message: 'Shopping list cleared',
    });
  };

  // Add a product from catalog or suggestions directly
  const handleAddToCart = (product, quantity = 1) => {
    setShoppingList((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.productId === product.id || i.name.toLowerCase() === product.name.toLowerCase()
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + quantity,
          checked: false,
        };
        return updated;
      } else {
        const newItem = {
          id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          productId: product.id,
          name: product.name,
          category: product.category,
          quantity,
          unit: product.unit || 'unit',
          price: product.price,
          image: product.image || '🛒',
          checked: false,
          addedAt: Date.now(),
        };
        return [newItem, ...prev];
      }
    });

    recordPurchaseInHistory(product);

    setStatusMessage({
      type: 'success',
      message: `Added ${product.name} to your list`,
    });
  };

  // Search filter updater
  const handleSearchChange = (updates) => {
    setSearchCriteria((prev) => ({ ...prev, ...updates }));
  };

  const handleResetSearch = () => {
    setSearchCriteria({
      query: '',
      brand: '',
      minPrice: null,
      maxPrice: null,
    });
  };

  // Totals calculations
  const totalItemsCount = shoppingList.reduce(
    (sum, item) => sum + (Number(item.quantity) || 1),
    0
  );
  const totalEstimatedPrice = shoppingList.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
    0
  );

  return (
    <div className="app-shell">
      {/* Top Navigation & Status */}
      <Header
        selectedLanguage={selectedLanguage}
        onLanguageChange={handleLanguageChange}
        totalItemsCount={totalItemsCount}
        totalEstimatedPrice={totalEstimatedPrice}
        isSpeechSupported={isSpeechSupported}
      />

      <main className="main-content-container">
        {/* Dynamic Status / Feedback Alert */}
        <StatusBanner
          status={statusMessage}
          onDismiss={() => setStatusMessage(null)}
        />

        {/* Hero Voice Control Section */}
        <VoiceControl
          voiceState={voiceState}
          transcript={transcript}
          isListening={isListening}
          onToggleListen={handleToggleListen}
          isSupported={isSpeechSupported}
        />

        {/* Fallback Command Input & Quick Chips */}
        <CommandInput
          onExecuteCommand={handleExecuteCommand}
          isProcessing={voiceState === 'processing'}
        />

        {/* Mobile Navigation Tabs (visible only on mobile viewports <860px) */}
        <nav className="mobile-tabs-nav" aria-label="Mobile Navigation">
          <button
            type="button"
            onClick={() => setActiveMobileTab('list')}
            className={`mobile-tab-btn ${activeMobileTab === 'list' ? 'tab-active' : ''}`}
          >
            📋 Shopping List ({shoppingList.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveMobileTab('suggestions')}
            className={`mobile-tab-btn ${activeMobileTab === 'suggestions' ? 'tab-active' : ''}`}
          >
            ✨ Suggestions
          </button>
          <button
            type="button"
            onClick={() => setActiveMobileTab('search')}
            className={`mobile-tab-btn ${activeMobileTab === 'search' ? 'tab-active' : ''}`}
          >
            🔍 Search
          </button>
        </nav>

        {/* Main Content Layout Grid */}
        <div className="content-layout-grid">
          {/* Primary Left Column: Shopping List (Always visible on Desktop) */}
          <div className={`layout-primary-col ${activeMobileTab !== 'list' ? 'mobile-view-hidden' : ''}`}>
            <ShoppingList
              items={shoppingList}
              onIncrement={handleIncrement}
              onDecrement={handleDecrement}
              onRemove={handleRemove}
              onToggleCheck={handleToggleCheck}
              onClearList={handleClearList}
            />
          </div>

          {/* Secondary Right Column: Smart Suggestions & Catalog Explorer */}
          <div className={`layout-secondary-col ${activeMobileTab === 'list' ? 'mobile-view-hidden' : ''}`}>
            {/* Desktop Tab Switcher */}
            <div className="desktop-view-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeDesktopTab === 'search'}
                onClick={() => setActiveDesktopTab('search')}
                className={`desktop-tab-btn ${activeDesktopTab === 'search' ? 'desktop-tab-active' : ''}`}
              >
                🔍 Voice & Catalog Search
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeDesktopTab === 'suggestions'}
                onClick={() => setActiveDesktopTab('suggestions')}
                className={`desktop-tab-btn ${activeDesktopTab === 'suggestions' ? 'desktop-tab-active' : ''}`}
              >
                ✨ Smart Suggestions
              </button>
            </div>

            {/* Smart Suggestions View */}
            <div className={activeDesktopTab !== 'suggestions' && activeMobileTab !== 'suggestions' ? 'tab-panel-hidden' : ''}>
              <SmartSuggestions
                recommendations={smartRecommendations}
                onAddSuggestion={handleAddToCart}
              />
            </div>

            {/* Catalog Search View */}
            <div className={activeDesktopTab !== 'search' && activeMobileTab !== 'search' ? 'tab-panel-hidden' : ''}>
              <SearchSection
                searchQuery={searchCriteria.query}
                brandFilter={searchCriteria.brand}
                minPrice={searchCriteria.minPrice}
                maxPrice={searchCriteria.maxPrice}
                onSearchChange={handleSearchChange}
                onResetSearch={handleResetSearch}
                onAddToCart={handleAddToCart}
                currentShoppingList={shoppingList}
              />
            </div>
          </div>
        </div>
      </main>

      {/* App Footer */}
      <footer className="app-footer">
        <p>
          Voice Command Shopping Assistant &bull; Production React + Web Speech API
        </p>
      </footer>
    </div>
  );
}
