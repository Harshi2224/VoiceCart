import { useState, useEffect, useRef, useTransition } from 'react';
import Header from './components/Header.jsx';
import VoiceControl from './components/VoiceControl.jsx';
import StatusBanner from './components/StatusBanner.jsx';
import CommandInput from './components/CommandInput.jsx';
import ShoppingList from './components/ShoppingList.jsx';
import SearchSection from './components/SearchSection.jsx';
import SmartSuggestions from './components/SmartSuggestions.jsx';
import CheckoutFlow from './components/CheckoutFlow.jsx';
import AuthModal from './components/AuthModal.jsx';
import UserHistoryModal from './components/UserHistoryModal.jsx';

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
import { getCurrentUser, logoutUser } from './utils/auth.js';
import { recordUserActivity } from './utils/userHistory.js';

export default function App() {
  // Shopping list state
  const [shoppingList, setShoppingList] = useState(() => getStoredShoppingList());

  // User Auth & History State
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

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

  // Reset voice state to idle after success or error display
  useEffect(() => {
    if (voiceState === 'success' || voiceState === 'error') {
      const timer = setTimeout(() => {
        setVoiceState('idle');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [voiceState]);

  const handleLanguageChange = (newLang) => {
    setSelectedLanguage(newLang);
    const updated = { ...preferences, defaultLanguage: newLang };
    setPreferences(updated);
    saveStoredPreferences(updated);
  };

  const handleLogout = () => {
    logoutUser();
    setCurrentUser(null);
    setStatusMessage({
      type: 'info',
      message: 'You have been logged out.',
    });
  };

  // Process user command text (voice or typed)
  const handleExecuteCommand = (rawText) => {
    if (!rawText || !rawText.trim()) return;

    setVoiceState('processing');
    setTranscript(rawText);

    // Record in recent commands history
    const recent = getRecentCommands();
    const parsed = parseCommand(rawText);

    if (currentUser) {
      recordUserActivity(currentUser.email, {
        type: 'VOICE_COMMAND',
        action: `Command: "${rawText}"`,
        details: rawText,
      });
    }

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
              price: matchedProduct ? matchedProduct.price : 50,
              image: matchedProduct?.image || '🛒',
              imageUrl: matchedProduct?.imageUrl || null,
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

        if (currentUser) {
          recordUserActivity(currentUser.email, {
            type: 'ADD_ITEM',
            action: `Added ${itemName} (x${itemQuantity})`,
            itemName: itemName,
            quantity: itemQuantity,
          });
        }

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

          if (currentUser) {
            recordUserActivity(currentUser.email, {
              type: 'REMOVE_ITEM',
              action: `Removed ${removedItemName}`,
              itemName: removedItemName,
            });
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
              price: matchedProduct ? matchedProduct.price : 50,
              image: matchedProduct?.image || '🛒',
              imageUrl: matchedProduct?.imageUrl || null,
              checked: false,
              addedAt: Date.now(),
            };
            itemModified = true;
            return [newItem, ...prev];
          }
        });

        if (currentUser) {
          recordUserActivity(currentUser.email, {
            type: 'QTY_CHANGE',
            action: `Updated ${modifiedItemName} quantity to ${newQty}`,
            itemName: modifiedItemName,
            quantity: newQty,
          });
        }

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
        const priceLabel = parsed.maxPrice ? ` under ₹${parsed.maxPrice}` : '';
        const brandLabel = parsed.brand ? ` ${parsed.brand}` : '';
        setStatusMessage({
          type: 'success',
          message: `Searching for${brandLabel} "${parsed.query}"${priceLabel}`,
        });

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
        if (currentUser) {
          recordUserActivity(currentUser.email, {
            type: 'CLEAR_LIST',
            action: 'Cleared entire shopping list',
          });
        }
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
        saveRecentCommands([
          { id: `cmd-${Date.now()}`, text: rawText, intent: 'UNKNOWN', success: false, timestamp: Date.now() },
          ...recent,
        ]);
        setVoiceState('error');
        setStatusMessage({
          type: 'error',
          message: parsed.message || "I couldn't understand that command. Try 'Add milk'.",
          suggestion: parsed.suggestion || "Try saying: 'Add 2 bottles of water' or 'Buy 5 oranges'",
        });
        break;
      }
    }
  };

  // Voice Microphone Toggle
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
        message: 'Native Web Speech API is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Apple Safari!',
      });
      return;
    }

    // Abort any lingering active instance
    if (speechRecognizerRef.current) {
      speechRecognizerRef.current.abort();
    }

    try {
      const recognizer = createSpeechRecognizer({
        language: selectedLanguage,
        onStart: () => {
          setIsListening(true);
          setVoiceState('listening');
          setTranscript('');
        },
        onInterim: (interimText) => {
          setTranscript(interimText);
        },
        onResult: (finalText) => {
          setIsListening(false);
          setTranscript(finalText);
          handleExecuteCommand(finalText);
        },
        onError: (err) => {
          setIsListening(false);
          if (err.type !== 'aborted') {
            setVoiceState('error');
            if (err.message) {
              setStatusMessage({
                type: 'error',
                message: err.message,
              });
            }
          } else {
            setVoiceState('idle');
          }
        },
        onEnd: ({ hadResult }) => {
          setIsListening(false);
          setVoiceState((curr) => (curr === 'listening' ? 'idle' : curr));
        },
      });

      speechRecognizerRef.current = recognizer;
      if (recognizer) {
        recognizer.start();
      }
    } catch (err) {
      console.error('Speech recognition error:', err);
      setIsListening(false);
      setVoiceState('error');
      setStatusMessage({
        type: 'error',
        message: 'Failed to start speech recognition. Please check microphone permissions in your browser.',
      });
    }
  };

  // Shopping List item mutations
  const handleIncrement = (itemId) => {
    setShoppingList((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const nextQty = (item.quantity || 1) + 1;
          if (currentUser) {
            recordUserActivity(currentUser.email, {
              type: 'QTY_CHANGE',
              action: `Increased ${item.name} quantity to ${nextQty}`,
              itemName: item.name,
              quantity: nextQty,
            });
          }
          return { ...item, quantity: nextQty };
        }
        return item;
      })
    );
  };

  const handleDecrement = (itemId) => {
    setShoppingList((prev) =>
      prev
        .map((item) => {
          if (item.id === itemId) {
            const nextQty = (item.quantity || 1) - 1;
            if (nextQty > 0) {
              if (currentUser) {
                recordUserActivity(currentUser.email, {
                  type: 'QTY_CHANGE',
                  action: `Decreased ${item.name} quantity to ${nextQty}`,
                  itemName: item.name,
                  quantity: nextQty,
                });
              }
              return { ...item, quantity: nextQty };
            }
            if (currentUser) {
              recordUserActivity(currentUser.email, {
                type: 'REMOVE_ITEM',
                action: `Removed ${item.name}`,
                itemName: item.name,
              });
            }
            return null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const handleRemove = (itemId) => {
    const itemToRemove = shoppingList.find((i) => i.id === itemId);
    setShoppingList((prev) => prev.filter((item) => item.id !== itemId));

    if (itemToRemove) {
      if (currentUser) {
        recordUserActivity(currentUser.email, {
          type: 'REMOVE_ITEM',
          action: `Removed ${itemToRemove.name}`,
          itemName: itemToRemove.name,
        });
      }

      setStatusMessage({
        type: 'info',
        message: `Removed ${itemToRemove.name} from list`,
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
    if (currentUser) {
      recordUserActivity(currentUser.email, {
        type: 'CLEAR_LIST',
        action: 'Cleared entire shopping list',
      });
    }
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
          imageUrl: product.imageUrl || null,
          checked: false,
          addedAt: Date.now(),
        };
        return [newItem, ...prev];
      }
    });

    recordPurchaseInHistory(product);

    if (currentUser) {
      recordUserActivity(currentUser.email, {
        type: 'ADD_ITEM',
        action: `Added ${product.name} (x${quantity})`,
        itemName: product.name,
        quantity: quantity,
      });
    }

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
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
        onOpenHistory={() => setIsHistoryOpen(true)}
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
              <span className="nav-tab-badge badge-purple">{totalSuggestionsCount}</span>
            )}
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="app-main-content">
        {/* Global Feedback Banner */}
        <StatusBanner
          status={statusMessage}
          onDismiss={() => setStatusMessage(null)}
        />

        {/* ===================================================================
            VIEW 1: VOICE SHOPPING VIEW (HERO & VOICE COMMAND CENTER)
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

                  {/* Clickable 3D Grocery Basket Image -> Opens Shopping List */}
                  <div
                    className="hero-grocery-illustration hero-basket-clickable"
                    onClick={() => setActiveTab('list')}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setActiveTab('list')}
                    title="Click to view your Shopping List"
                  >
                    <img
                      src="/hero-grocery-basket.jpg"
                      alt="3D Green Grocery Basket with Fresh Groceries - Click to view Shopping List"
                      className="hero-grocery-img"
                    />
                    <span className="basket-click-badge">View List 🛒</span>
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

            {/* Dynamic Full Shopping List Summary Section */}
            <section className="home-summary-section" aria-label="Shopping List Summary">
              <div className="home-summary-header">
                <div className="home-summary-header-left">
                  <span className="home-summary-badge-icon" aria-hidden="true">🛒</span>
                  <div>
                    <h3 className="home-summary-title">Shopping List Summary</h3>
                    <span className="home-summary-subtitle">
                      {shoppingList.length === 0
                        ? '0 items in list'
                        : `${totalItemsCount} item${totalItemsCount !== 1 ? 's' : ''} (${shoppingList.length} unique)`}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="home-summary-cta-btn"
                  aria-label="View Full Shopping List"
                >
                  View Full List {shoppingList.length > 0 ? `(${shoppingList.length}) ` : ''}&rarr;
                </button>
              </div>

              {shoppingList.length === 0 ? (
                <div className="home-summary-empty">
                  <span className="home-empty-icon" aria-hidden="true">🧺</span>
                  <p className="home-empty-title">Your shopping list is empty</p>
                  <p className="home-empty-desc">
                    Use voice or search to add items.
                  </p>
                </div>
              ) : (
                <div className="home-summary-content">
                  <div className="home-summary-table-header">
                    <span className="col-item">Item</span>
                    <span className="col-qty">Quantity</span>
                    <span className="col-price">Est. Price</span>
                  </div>

                  <ul className="home-summary-items-list">
                    {shoppingList.map((item) => {
                      const itemTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
                      return (
                        <li key={item.id} className="home-summary-row">
                          <div className="home-summary-item-name">
                            <span className="home-summary-item-icon" aria-hidden="true">
                              {item.image || '🛒'}
                            </span>
                            <span className="item-text-name">{item.name}</span>
                          </div>
                          <div className="home-summary-qty">
                            ×{item.quantity} {item.unit ? <span className="unit-text">{item.unit}</span> : ''}
                          </div>
                          <div className="home-summary-price">
                            ₹{itemTotal.toFixed(2)}
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="home-summary-footer">
                    <span className="home-summary-total-label">Total Estimated</span>
                    <span className="home-summary-total-amount">₹{totalEstimatedPrice.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ===================================================================
            VIEW 2: SHOPPING LIST VIEW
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
                currentUser={currentUser}
                onBackToCart={() => setIsCheckingOut(false)}
                onClearCart={() => {
                  setShoppingList([]);
                  if (currentUser) {
                    recordUserActivity(currentUser.email, {
                      type: 'CHECKOUT',
                      action: 'Completed order checkout',
                      details: `Total: ₹${totalEstimatedPrice.toFixed(2)}`,
                    });
                  }
                }}
                onContinueShopping={() => {
                  setIsCheckingOut(false);
                  setActiveTab('voice');
                }}
              />
            )}
          </div>
        )}

        {/* ===================================================================
            VIEW 3: CATALOG SEARCH VIEW
            =================================================================== */}
        {activeTab === 'catalog' && (
          <div className="tab-view-container view-catalog">
            <SearchSection
              searchCriteria={searchCriteria}
              onSearchChange={handleSearchChange}
              onResetSearch={handleResetSearch}
              shoppingList={shoppingList}
              onAddToCart={handleAddToCart}
            />
          </div>
        )}

        {/* ===================================================================
            VIEW 4: SMART SUGGESTIONS VIEW
            =================================================================== */}
        {activeTab === 'suggestions' && (
          <div className="tab-view-container view-suggestions">
            <SmartSuggestions
              recommendations={smartRecommendations}
              historySuggestions={smartRecommendations.historySuggestions}
              seasonalSaleSuggestions={smartRecommendations.seasonalSaleSuggestions}
              substituteSuggestions={smartRecommendations.substituteSuggestions}
              shoppingList={shoppingList}
              currentShoppingList={shoppingList}
              onAddSuggestion={handleAddToCart}
            />
          </div>
        )}
      </main>

      {/* User Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          setStatusMessage({
            type: 'success',
            message: `Welcome to VoiceCart, ${user.name}!`,
          });
        }}
      />

      {/* User History Modal */}
      <UserHistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        currentUser={currentUser}
      />

      {/* Minimal Footer */}
      <footer className="app-footer">
        <p>VoiceCart &copy; 2026 Smart Grocery Shopping. Powered by Web Speech API.</p>
      </footer>
    </div>
  );
}
