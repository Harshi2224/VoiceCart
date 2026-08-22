/**
 * Deterministic NLP Command Parser for Voice Command Shopping Assistant.
 * Parses user voice transcripts and typed inputs into structured actions.
 * No external LLM/cloud APIs required - transparent, robust, and deterministic.
 */

import { PRODUCTS } from '../data/products.js';
import { findBestProductMatch } from './searchFilter.js';

// Number words mapping (English, Hindi, Tamil)
const NUMBER_WORDS = {
  'a': 1,
  'an': 1,
  'one': 1,
  'two': 2,
  'three': 3,
  'four': 4,
  'five': 5,
  'six': 6,
  'seven': 7,
  'eight': 8,
  'nine': 9,
  'ten': 10,
  'eleven': 11,
  'twelve': 12,
  'dozen': 12,
  'a dozen': 12,
  'half': 0.5,
  'couple': 2,
  'a couple': 2,
  // Hindi numbers
  'एक': 1,
  'दो': 2,
  'तीन': 3,
  'चार': 4,
  'पांच': 5,
  'पाँच': 5,
  'छह': 6,
  'सात': 7,
  'आठ': 8,
  'नौ': 9,
  'दस': 10,
  'दर्जन': 12,
  // Tamil numbers
  'ஒன்று': 1,
  'இரண்டு': 2,
  'மூன்று': 3,
  'நான்கு': 4,
  'ஐந்து': 5,
  'ஆறு': 6,
  'ஏழு': 7,
  'எட்டு': 8,
  'ஒன்பது': 9,
  'பத்து': 10,
};

// Recognized Units
const KNOWN_UNITS = [
  'bottles of', 'bottle of', 'bottles', 'bottle',
  'litres of', 'litre of', 'liters of', 'liter of', 'litres', 'litre', 'liters', 'liter', 'l',
  'kilograms of', 'kilogram of', 'kg of', 'kgs of', 'kg', 'kgs', 'kilos', 'kilo',
  'grams of', 'gram of', 'g of', 'grams', 'gram', 'g',
  'packs of', 'pack of', 'packs', 'pack', 'packets of', 'packet of', 'packets', 'packet',
  'boxes of', 'box of', 'boxes', 'box',
  'bags of', 'bag of', 'bags', 'bag',
  'cans of', 'can of', 'cans', 'can',
  'rolls of', 'roll of', 'rolls', 'roll',
  'pieces of', 'piece of', 'pieces', 'piece', 'pcs',
  'loaves of', 'loaf of', 'loaves', 'loaf',
  'tubs of', 'tub of', 'tubs', 'tub',
  'dozens of', 'dozen of', 'dozen',
  // Hindi units
  'लीटर', 'किलो', 'ग्राम', 'पैकेट', 'बोतल', 'दर्जन',
  // Tamil units
  'லிட்டர்', 'கிலோ', 'பாக்கெட்', 'பாட்டில்',
];

// Clean text: lowercase, remove punctuation except hyphens/decimals, trim whitespace
export function normalizeText(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[.,?!;:()'"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract numerical quantity from a phrase
 * @param {string} text
 * @returns {{ quantity: number|null, cleanedText: string }}
 */
export function extractQuantity(text) {
  let cleaned = text;

  // 1. Check for numeric digits (e.g. "2", "5", "0.5")
  const digitMatch = cleaned.match(/\b(\d+(\.\d+)?)\b/);
  if (digitMatch) {
    const quantity = parseFloat(digitMatch[1]);
    cleaned = cleaned.replace(digitMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { quantity, cleanedText: cleaned };
  }

  // 2. Check for number words
  for (const [word, num] of Object.entries(NUMBER_WORDS)) {
    const regex = new RegExp(`\\b${word}\\b`, 'i');
    if (regex.test(cleaned)) {
      cleaned = cleaned.replace(regex, ' ').replace(/\s+/g, ' ').trim();
      return { quantity: num, cleanedText: cleaned };
    }
  }

  return { quantity: null, cleanedText: cleaned };
}

/**
 * Extract unit from text (e.g. "bottles of", "kg", "litre")
 * @param {string} text
 * @returns {{ unit: string|null, cleanedText: string }}
 */
export function extractUnit(text) {
  let cleaned = text;

  for (const knownUnit of KNOWN_UNITS) {
    const regex = new RegExp(`\\b${knownUnit}\\b`, 'i');
    if (regex.test(cleaned)) {
      const unit = knownUnit.replace(/\s+of$/i, '').trim();
      cleaned = cleaned.replace(regex, ' ').replace(/\s+/g, ' ').trim();
      return { unit, cleanedText: cleaned };
    }
  }

  return { unit: null, cleanedText: cleaned };
}

/**
 * Extract price constraints (minPrice, maxPrice) from search phrases
 * Supports: "under 5 dollars", "under 100", "below $10", "between 50 and 150", "from 10 to 20", "over 5"
 * @param {string} text
 * @returns {{ minPrice: number|null, maxPrice: number|null, cleanedText: string }}
 */
export function extractPriceConstraints(text) {
  let cleaned = text;

  // Pattern: "between X and Y" or "from X to Y"
  const betweenMatch = cleaned.match(/(?:between|from)\s+\$?(\d+(?:\.\d+)?)\s+(?:and|to)\s+\$?(\d+(?:\.\d+)?)(?:\s+(?:dollars|bucks|rupees|rs|usd))?/i);
  if (betweenMatch) {
    const minPrice = parseFloat(betweenMatch[1]);
    const maxPrice = parseFloat(betweenMatch[2]);
    cleaned = cleaned.replace(betweenMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { minPrice, maxPrice, cleanedText: cleaned };
  }

  // Pattern: "under X" or "below X" or "less than X"
  const underMatch = cleaned.match(/(?:under|below|less\s+than)\s+\$?(\d+(?:\.\d+)?)(?:\s+(?:dollars|bucks|rupees|rs|usd))?/i);
  if (underMatch) {
    const maxPrice = parseFloat(underMatch[1]);
    cleaned = cleaned.replace(underMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { minPrice: null, maxPrice, cleanedText: cleaned };
  }

  // Pattern: "above X" or "over X" or "more than X"
  const overMatch = cleaned.match(/(?:above|over|more\s+than)\s+\$?(\d+(?:\.\d+)?)(?:\s+(?:dollars|bucks|rupees|rs|usd))?/i);
  if (overMatch) {
    const minPrice = parseFloat(overMatch[1]);
    cleaned = cleaned.replace(overMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { minPrice, maxPrice: null, cleanedText: cleaned };
  }

  return { minPrice: null, maxPrice: null, cleanedText: cleaned };
}

/**
 * Extract brand name from catalog brands
 * @param {string} text
 * @returns {{ brand: string|null, cleanedText: string }}
 */
export function extractBrand(text) {
  const brands = [...new Set(PRODUCTS.map((p) => p.brand))];
  let cleaned = text;

  for (const brand of brands) {
    const regex = new RegExp(`\\b${brand}\\b`, 'i');
    if (regex.test(cleaned)) {
      return { brand, cleanedText: cleaned.replace(regex, ' ').replace(/\s+/g, ' ').trim() };
    }
  }

  return { brand: null, cleanedText: cleaned };
}

/**
 * Main deterministic command parser function.
 * Parses spoken voice phrases or typed commands into actionable intents.
 * @param {string} rawInput - Voice transcript or typed string
 * @returns {Object} Parsed command object
 */
export function parseCommand(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') {
    return {
      intent: 'UNKNOWN',
      rawText: '',
      message: 'Please speak or type a command.',
      confidence: 0,
    };
  }

  const rawText = rawInput.trim();
  let normalized = normalizeText(rawInput);

  // Remove politeness / filler phrases
  const fillerPrefixes = [
    /^(please|can you|could you|would you|kindly|hey|hello|assistant)\s+/i,
    /^(i need to|i'd like to|i would like to|i want to|i wanna|let's|lets)\s+/i,
  ];
  for (const prefix of fillerPrefixes) {
    normalized = normalized.replace(prefix, '').trim();
  }

  // 1. CLEAR / EMPTY LIST INTENT
  if (
    normalized === 'clear all' ||
    normalized === 'clear list' ||
    normalized === 'clear shopping list' ||
    normalized === 'delete all' ||
    normalized === 'empty list' ||
    normalized === 'empty shopping list' ||
    normalized.includes('लिस्ट साफ') ||
    normalized.includes('எல்லாவற்றையும் அழி')
  ) {
    return {
      intent: 'CLEAR',
      rawText,
      message: 'Cleared all items from shopping list',
    };
  }

  // 2. MODIFY / UPDATE QUANTITY INTENT
  // Examples: "Change milk quantity to 3", "Make oranges 6", "Update water to 4 bottles", "Set apples to 2", "Make 6 oranges"
  const modifyRegex = /^(?:change|make|update|set|modify)\s+(.+?)\s+(?:quantity\s+to|qty\s+to|to|as)\s+(.+)$/i;
  const directMakeRegex = /^(?:make|set|change|update)\s+(.+?)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)$/i;
  const invertedModifyRegex = /^(?:make|set|change|update)\s+(?:to\s+)?(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(.+)$/i;

  let modifyMatch = normalized.match(modifyRegex);
  let itemPhrase = '';
  let qtyUnitPhrase = '';

  if (modifyMatch) {
    itemPhrase = modifyMatch[1].trim();
    qtyUnitPhrase = modifyMatch[2].trim();
  } else {
    const directMatch = normalized.match(directMakeRegex);
    if (directMatch) {
      itemPhrase = directMatch[1].trim();
      qtyUnitPhrase = directMatch[2].trim();
      modifyMatch = directMatch;
    } else {
      const invertedMatch = normalized.match(invertedModifyRegex);
      if (invertedMatch) {
        qtyUnitPhrase = invertedMatch[1].trim();
        itemPhrase = invertedMatch[2].trim();
        modifyMatch = invertedMatch;
      }
    }
  }

  if (modifyMatch && itemPhrase && qtyUnitPhrase) {
    const { quantity } = extractQuantity(qtyUnitPhrase);
    const { unit } = extractUnit(qtyUnitPhrase);
    const targetQty = quantity || 1;

    const matchedProduct = findBestProductMatch(itemPhrase);
    const itemName = matchedProduct ? matchedProduct.name : capitalizeWords(itemPhrase);

    return {
      intent: 'MODIFY',
      rawText,
      item: itemName,
      quantity: targetQty,
      unit: unit || matchedProduct?.unit || 'unit',
      productId: matchedProduct?.id || null,
      category: matchedProduct?.category || 'General',
      matchedProduct,
      message: `Changed ${itemName} quantity to ${targetQty}`,
    };
  }

  // Multilingual modify: "दूध की मात्रा 3 करें", "संतरे 6 कर दो"
  if (normalized.includes('मात्रा') || normalized.includes('कर दो') || normalized.includes('करें') || normalized.includes('ஆக மாற்று')) {
    const { quantity } = extractQuantity(normalized);
    let itemPart = normalized
      .replace(/की मात्रा/g, '')
      .replace(/मात्रा/g, '')
      .replace(/कर दो/g, '')
      .replace(/करें/g, '')
      .replace(/ஆக மாற்று/g, '')
      .replace(/அளவு/g, '')
      .trim();
    const cleanItem = extractQuantity(itemPart).cleanedText;
    const matchedProduct = findBestProductMatch(cleanItem);
    const itemName = matchedProduct ? matchedProduct.name : cleanItem;

    if (quantity) {
      return {
        intent: 'MODIFY',
        rawText,
        item: itemName,
        quantity,
        unit: matchedProduct?.unit || 'unit',
        productId: matchedProduct?.id || null,
        category: matchedProduct?.category || 'General',
        matchedProduct,
        message: `Changed ${itemName} quantity to ${quantity}`,
      };
    }
  }

  // 3. REMOVE / DELETE INTENT
  // Examples: "Remove milk from my list", "Delete apples", "Take bread off my list", "Remove 2 oranges", "हटाएं", "நீக்கு"
  const removePrefixes = [
    /^(?:remove|delete|drop|discard)\s+/i,
    /^(?:take\s+off|take\s+out)\s+/i,
    /^(?:get\s+rid\s+of)\s+/i,
  ];

  let isRemoveIntent = false;
  let removeRemainder = normalized;

  for (const rx of removePrefixes) {
    if (rx.test(removeRemainder)) {
      isRemoveIntent = true;
      removeRemainder = removeRemainder.replace(rx, '').trim();
      break;
    }
  }

  // Check phrase endings like "... from my list", "... off the list", "... from shopping list"
  if (isRemoveIntent || /from\s+(?:my\s+|the\s+)?(?:shopping\s+)?list$/i.test(removeRemainder) || /off\s+(?:my\s+|the\s+)?(?:shopping\s+)?list$/i.test(removeRemainder)) {
    removeRemainder = removeRemainder
      .replace(/\s+from\s+(?:my\s+|the\s+)?(?:shopping\s+)?list$/i, '')
      .replace(/\s+off\s+(?:my\s+|the\s+)?(?:shopping\s+)?list$/i, '')
      .trim();

    // Clean any leading quantity if user said "remove 2 apples"
    const { cleanedText } = extractQuantity(removeRemainder);
    const finalCleanItem = extractUnit(cleanedText).cleanedText;

    const matchedProduct = findBestProductMatch(finalCleanItem);
    const itemName = matchedProduct ? matchedProduct.name : finalCleanItem;

    return {
      intent: 'REMOVE',
      rawText,
      item: itemName,
      productId: matchedProduct?.id || null,
      matchedProduct,
      message: `Removed ${itemName} from your list`,
    };
  }

  // Multilingual remove: Hindi ("हटाएं", "निकालें") / Tamil ("நீக்கு", "அகற்று")
  if (
    normalized.includes('हटाएं') ||
    normalized.includes('हटाओ') ||
    normalized.includes('निकालें') ||
    normalized.includes('நீக்கு') ||
    normalized.includes('அகற்று')
  ) {
    const cleanItem = normalized
      .replace(/हटाएं|हटाओ|निकालें|நீக்கு|அகற்று|से|இருந்து/g, '')
      .trim();
    const matchedProduct = findBestProductMatch(cleanItem);
    const itemName = matchedProduct ? matchedProduct.name : cleanItem;

    return {
      intent: 'REMOVE',
      rawText,
      item: itemName,
      productId: matchedProduct?.id || null,
      matchedProduct,
      message: `Removed ${itemName} from your list`,
    };
  }

  // 4. SEARCH / FIND INTENT
  // Examples: "Find me organic apples", "Find toothpaste under 5 dollars", "Show Colgate under 100", "Find 1 litre milk", "Find Dove soap between 50 and 150", "ढूंढें", "தேடு"
  const searchPrefixes = [
    /^(?:find|search|show|look\s+for|locate|filter|where\s+is|display)\s+/i,
  ];

  let isSearchIntent = false;
  let searchRemainder = normalized;

  for (const rx of searchPrefixes) {
    if (rx.test(searchRemainder)) {
      isSearchIntent = true;
      searchRemainder = searchRemainder.replace(rx, '').trim();
      break;
    }
  }

  // Multilingual search keywords
  if (!isSearchIntent) {
    if (
      normalized.includes('ढूंढें') ||
      normalized.includes('खोजें') ||
      normalized.includes('दिखाएं') ||
      normalized.includes('தேடு') ||
      normalized.includes('காட்டு')
    ) {
      isSearchIntent = true;
      searchRemainder = searchRemainder
        .replace(/ढूंढें|खोजें|दिखाएं|தேடு|காட்டு/g, '')
        .trim();
    }
  }

  if (isSearchIntent) {
    // Remove "me", "some" filler after find (e.g. "find me organic apples")
    searchRemainder = searchRemainder.replace(/^(?:me|some|all|the|for)\s+/i, '').trim();

    // Extract price constraints
    const { minPrice, maxPrice, cleanedText: priceCleaned } = extractPriceConstraints(searchRemainder);
    // Extract brand
    const { brand, cleanedText: brandCleaned } = extractBrand(priceCleaned);

    const queryTerm = brandCleaned.trim();

    return {
      intent: 'SEARCH',
      rawText,
      query: queryTerm || brand || 'products',
      brand: brand || null,
      minPrice,
      maxPrice,
      message: `Searching for ${queryTerm || brand || 'matching items'}`,
    };
  }

  // 5. ADD INTENT
  // Examples: "Add milk", "I need apples", "I want to buy bananas", "Add 2 bottles of water", "Buy 5 oranges", "Get bread"
  const addPrefixes = [
    /^(?:add|need|buy|get|purchase|include|put|bring)\s+/i,
    /^(?:i\s+need|i\s+want\s+to\s+buy|i\s+want|we\s+need)\s+/i,
  ];

  let isAddIntent = false;
  let addRemainder = normalized;

  for (const rx of addPrefixes) {
    if (rx.test(addRemainder)) {
      isAddIntent = true;
      addRemainder = addRemainder.replace(rx, '').trim();
      break;
    }
  }

  // Multilingual add: "दूध जोड़ें", "मुझे सेब चाहिए", "பால் சேர்", "ஆப்பிள் வேண்டும்"
  if (!isAddIntent) {
    if (
      normalized.includes('जोड़ें') ||
      normalized.includes('चाहिए') ||
      normalized.includes('खरीदें') ||
      normalized.includes('சேர்') ||
      normalized.includes('வேண்டும்')
    ) {
      isAddIntent = true;
      addRemainder = addRemainder
        .replace(/जोड़ें|चाहिए|खरीदें|சேர்|வேண்டும்|எனக்கு|मुझे/g, '')
        .trim();
    }
  }

  // If there's an add intent OR if the phrase is a standalone product like "apples" or "2 bottles of water"
  let { quantity, cleanedText: textAfterQty } = extractQuantity(addRemainder);
  let { unit, cleanedText: textAfterUnit } = extractUnit(textAfterQty);

  // Clean trailing "to my list", "to list", "in list"
  let cleanItemName = textAfterUnit
    .replace(/\s+(?:to|into|in)\s+(?:my\s+|the\s+)?(?:shopping\s+)?list$/i, '')
    .trim();

  // If item name is empty after removing keywords, fallback
  if (!cleanItemName) {
    cleanItemName = addRemainder;
  }

  // Match against catalog products
  const matchedProduct = findBestProductMatch(cleanItemName);
  const finalQty = quantity || 1;
  const finalUnit = unit || matchedProduct?.unit || 'unit';
  const finalName = matchedProduct ? matchedProduct.name : capitalizeWords(cleanItemName);

  // If an explicit ADD was detected OR we successfully matched a catalog product
  if (isAddIntent || matchedProduct) {
    const formattedQty = finalQty > 1 ? `${finalQty} ` : '';
    const formattedUnit = (unit && finalQty > 1) ? `${unit} of ` : (unit ? `${unit} ` : '');

    return {
      intent: 'ADD',
      rawText,
      item: finalName,
      quantity: finalQty,
      unit: finalUnit,
      productId: matchedProduct?.id || null,
      category: matchedProduct?.category || 'General',
      price: matchedProduct?.price || 2.99,
      image: matchedProduct?.image || '🛒',
      matchedProduct,
      message: `Added ${formattedQty}${formattedUnit}${finalName}`,
    };
  }

  // 6. UNKNOWN INTENT FALLBACK
  return {
    intent: 'UNKNOWN',
    rawText,
    message: "I couldn't understand that command. Try 'Add milk' or 'Find toothpaste under $5'.",
    suggestion: "Try saying: 'Add 2 bottles of water' or 'Buy 5 oranges'",
  };
}

function capitalizeWords(str) {
  if (!str) return '';
  return str
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
