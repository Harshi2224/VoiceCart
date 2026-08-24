import { useState, useEffect, useRef, useTransition } from 'react';
import Header from './components/Header.jsx';
import VoiceControl from './components/VoiceControl.jsx';
import StatusBanner from './components/StatusBanner.jsx';
import CommandInput from './components/CommandInput.jsx';
import ShoppingList from './components/ShoppingList.jsx';
import SearchSection from './components/SearchSection.jsx';
import SmartSuggestions from './components/SmartSuggestions.jsx';
import CheckoutFlow from './components/CheckoutFlow.jsx';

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

  // Active view tab state ('voice' | 'list' | 'catalog' | 'suggestions')
  const [activeTab, setActiveTab] = useState('voice');

  // Voice recognition states
  const [voiceState, setVoiceState] = useState('idle'); // 'idle' | 'listening' | 'processing' | 'success' | 'error'
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const speechRecognizerRef = useRef(null);

  // Feedback banner state
  const [statusMessage, setStatusMessage] = useState(null);

  // Checkout flow state
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Search and filter criteria
  const [searchCriteria, setSearchCriteria] = useState({
    query: '',
    brand: '',
    minPrice: null,
    maxPrice: null,
  });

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
   * Handles parsed ADD, REMOVE, MODIFY, SEARCH, CLEAR, VIEW_LIST and UNKNOWN intents.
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
        break;
      }

      case 'REMOVE': {
        const targetName = parsed.item.toLowerCase();
        const matchedItem = shoppingList.find(
          (i) =>
            i.name.toLowerCase().includes(targetName) ||
            targetName.includes(i.name.toLowerCase()) ||
            (parsed.productId && i.productId === parsed.productId)
        );

        if (matchedItem) {
          const removedItemName = matchedItem.name;
          const currentQty = matchedItem.quantity;
          let wasReduced = false;
          let nextQty = 0;

          if (parsed.quantity && parsed.quantity > 0) {
            if (currentQty > parsed.quantity) {
              nextQty = currentQty - parsed.quantity;
              wasReduced = true;
              setShoppingList((prev) =>
                prev.map((i) =>
                  i.id === matchedItem.id ? { ...i, quantity: nextQty } : i
                )
              );
            } else {
              setShoppingList((prev) => prev.filter((i) => i.id !== matchedItem.id));
            }
          } else {
            setShoppingList((prev) => prev.filter((i) => i.id !== matchedItem.id));
          }

          setVoiceState('success');
          setStatusMessage({
            type: 'success',
            message: wasReduced
              ? `Reduced ${removedItemName} quantity by ${parsed.quantity} (now ${nextQty})`
              : `Removed ${removedItemName} from your list`,
          });

          saveRecentCommands([
            { id: `cmd-${Date.now()}`, text: rawText, intent: 'REMOVE', success: true, timestamp: Date.now() },
            ...recent,
          ]);
        } else {
          setVoiceState('error');
          setStatusMessage({
            type: 'error',
            message: `"${parsed.item}" isn't currently in your shopping list.`,
            suggestion: `Try saying "Add ${parsed.item}" to add it.`,
          });

          saveRecentCommands([
            { id: `cmd-${Date.now()}`, text: rawText, intent: 'REMOVE', success: false, timestamp: Date.now() },
            ...recent,
          ]);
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

        // Automatically switch to Catalog Search view so search results are immediately visible
        setActiveTab('catalog');
        break;
      }

      case 'VIEW_LIST': {
        setVoiceState('success');
        setStatusMessage({
          type: 'info',
          message: 'Showing your shopping list',
        });
        setActiveTab('list');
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

  const handleToggleSelectAll = (shouldCheckAll) => {
    setShoppingList((prev) =>
      prev.map((item) => ({ ...item, checked: shouldCheckAll }))
    );
  };

  const handleClearList = () => {
    setShoppingList([]);
    setStatusMessage({
      type: 'info',
      message: 'Shopping list cleared',
    });
  };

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

  const totalSuggestionsCount = (smartRecommendations.historySuggestions.length + smartRecommendations.seasonalSaleSuggestions.length);

  return (
    <div className="app-shell">
      {/* Top Header Navigation & Status */}
      <Header
        selectedLanguage={selectedLanguage}
        onLanguageChange={handleLanguageChange}
        totalItemsCount={totalItemsCount}
        totalEstimatedPrice={totalEstimatedPrice}
        isSpeechSupported={isSpeechSupported}
      />

      {/* Main Multi-View Navigation Tab Bar */}
      <nav className="main-nav-tabs" aria-label="Main Navigation">
        <div className="nav-tabs-container" role="tablist">
          <button
            type="button"
            onClick={() => setActiveTab('voice')}
            className={`nav-tab-btn ${activeTab === 'voice' ? 'active active-tab-voice' : ''}`}
            aria-selected={activeTab === 'voice'}
            role="tab"
          >
            <span className="nav-tab-icon" aria-hidden="true">🎙️</span>
            <span className="nav-tab-text">Voice Shopping</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`nav-tab-btn ${activeTab === 'list' ? 'active active-tab-list' : ''}`}
            aria-selected={activeTab === 'list'}
            role="tab"
          >
            <span className="nav-tab-icon" aria-hidden="true">🛒</span>
            <span className="nav-tab-text">Shopping List</span>
            {shoppingList.length > 0 && (
              <span className="nav-tab-badge">{shoppingList.length}</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`nav-tab-btn ${activeTab === 'catalog' ? 'active active-tab-catalog' : ''}`}
            aria-selected={activeTab === 'catalog'}
            role="tab"
          >
            <span className="nav-tab-icon" aria-hidden="true">🔎</span>
            <span className="nav-tab-text">Catalog Search</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('suggestions')}
            className={`nav-tab-btn ${activeTab === 'suggestions' ? 'active active-tab-suggestions' : ''}`}
            aria-selected={activeTab === 'suggestions'}
            role="tab"
          >
            <span className="nav-tab-icon" aria-hidden="true">✨</span>
            <span className="nav-tab-text">Smart Suggestions</span>
            {totalSuggestionsCount > 0 && (
              <span className="nav-tab-badge badge-glow">{totalSuggestionsCount}</span>
            )}
          </button>
        </div>
      </nav>

      <main className="main-content-container">
        {/* Dynamic Status / Feedback Alert Banner */}
        <StatusBanner
          status={statusMessage}
          onDismiss={() => setStatusMessage(null)}
        />

        {/* ===================================================================
            VIEW 1: VOICE SHOPPING VIEW (CLEAN PRO SAAS WORKSPACE)
            =================================================================== */}
        {activeTab === 'voice' && (
          <div className="tab-view-container view-voice">
            {/* Unified 2-Column Hero Workspace */}
            <div className="hero-workspace-card">
              {/* 2-Column Composition (Left: Text & Info, Right: Microphone Controls) */}
              <div className="hero-grid-two-col">
                <div className="hero-col-left">
                  <div className="editorial-hero-badge">VOICE SHOPPING</div>
                  <h2 className="editorial-hero-title">
                    SHOP <span className="hero-title-accent">SMART.</span><br />
                    JUST SAY WHAT YOU NEED.
                  </h2>
                  <p className="editorial-hero-desc">
                    Build your grocery list by speaking or typing. English, Tamil and Hindi supported.
                  </p>
                  <div className="hero-language-pills">
                    <button
                      type="button"
                      onClick={() => handleLanguageChange('en-US')}
                      className={`hero-lang-pill ${selectedLanguage === 'en-US' ? 'lang-active' : ''}`}
                    >
                      EN English
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLanguageChange('ta-IN')}
                      className={`hero-lang-pill ${selectedLanguage === 'ta-IN' ? 'lang-active' : ''}`}
                    >
                      தமிழ் Tamil
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLanguageChange('hi-IN')}
                      className={`hero-lang-pill ${selectedLanguage === 'hi-IN' ? 'lang-active' : ''}`}
                    >
                      हिंदी Hindi
                    </button>
                  </div>
                </div>

                <div className="hero-col-right">
                  <VoiceControl
                    voiceState={voiceState}
                    transcript={transcript}
                    isListening={isListening}
                    onToggleListen={handleToggleListen}
                    isSupported={isSpeechSupported}
                  />
                  <div className="hero-grocery-illustration" aria-hidden="true">
                    <img
                      src="/hero-grocery-basket.jpg"
                      alt="3D Green Grocery Basket with Fresh Groceries"
                      className="hero-grocery-img"
                    />
                  </div>
                </div>
              </div>

              {/* Integrated Command Input inside Hero Workspace */}
              <div className="hero-command-row">
                <CommandInput
                  onExecuteCommand={handleExecuteCommand}
                  isProcessing={voiceState === 'processing'}
                />
              </div>
            </div>

            {/* Compact Persistent Shopping Status Bar */}
            <div className="list-status-bar">
              <div className="status-bar-left">
                <span className="status-bar-icon" aria-hidden="true">🛒</span>
                <span className="status-bar-title">Shopping List Summary</span>
              </div>

              {shoppingList.length === 0 ? (
                <p className="status-bar-empty">Your list is currently empty. Speak or type above to add items!</p>
              ) : (
                <div className="status-bar-items-row">
                  <div className="status-chips-inline">
                    {shoppingList.slice(0, 4).map((item) => (
                      <span key={item.id} className="status-chip">
                        <span className="chip-name">{item.name}</span>
                        <span className="chip-qty">×{item.quantity}</span>
                      </span>
                    ))}
                    {shoppingList.length > 4 && (
                      <span className="status-chip chip-more">+{shoppingList.length - 4} more</span>
                    )}
                  </div>
                  <div className="status-bar-total">
                    Est. Total: <strong>${totalEstimatedPrice.toFixed(2)}</strong>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className="status-bar-btn"
              >
                View Full List ({shoppingList.length}) &rarr;
              </button>
            </div>
          </div>
        )}

        {/* ===================================================================
            VIEW 2: SHOPPING LIST VIEW (DENSE SAAS LIST)
            =================================================================== */}
        {activeTab === 'list' && (
          <div className="tab-view-container view-list">
            {!isCheckingOut ? (
              <ShoppingList
                items={shoppingList}
                onIncrement={handleIncrement}
                onDecrement={handleDecrement}
                onRemove={handleRemove}
                onToggleCheck={handleToggleCheck}
                onToggleSelectAll={handleToggleSelectAll}
                onClearList={handleClearList}
                onProceedToCheckout={() => setIsCheckingOut(true)}
              />
            ) : (
              <CheckoutFlow
                items={shoppingList}
                totalEstimatedPrice={totalEstimatedPrice}
                onBackToCart={() => setIsCheckingOut(false)}
                onClearCart={() => setShoppingList([])}
                onContinueShopping={() => {
                  setIsCheckingOut(false);
                  setActiveTab('voice');
                }}
              />
            )}
          </div>
        )}

        {/* ===================================================================
            VIEW 3: CATALOG SEARCH VIEW (STRUCTURED SAAS GRID)
            =================================================================== */}
        {activeTab === 'catalog' && (
          <div className="tab-view-container view-catalog">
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
        )}

        {/* ===================================================================
            VIEW 4: SMART SUGGESTIONS VIEW (RESTRAINED AI RECOMMENDATIONS)
            =================================================================== */}
        {activeTab === 'suggestions' && (
          <div className="tab-view-container view-suggestions">
            <SmartSuggestions
              recommendations={smartRecommendations}
              onAddSuggestion={handleAddToCart}
              currentShoppingList={shoppingList}
            />
          </div>
        )}
      </main>
    </div>
  );
}
