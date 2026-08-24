/**
 * Deterministic NLP Command Parser for Voice Command Shopping Assistant.
 * Parses user voice transcripts and typed inputs into structured actions.
 * No external LLM/cloud APIs required - transparent, robust, and deterministic.
 */

import { PRODUCTS } from '../data/products.js';
import { findBestProductMatch } from './searchFilter.js';

// Number words mapping (English, Hindi, Tamil)
const NUMBER_WORDS = {
  // English
  'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
  // Hindi
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10,
  // Tamil
  'ஒன்று': 1, 'ஒரு': 1, 'இரண்டு': 2, 'ரெண்டு': 2, 'மூன்று': 3, 'மூணு': 3, 'நான்கு': 4, 'நாலு': 4, 'ஐந்து': 5, 'அஞ்சு': 5, 'ஆறு': 6, 'ஏழு': 7, 'எட்டு': 8, 'ஒன்பது': 9, 'பத்து': 10,
  // Transliterated Tamil
  'onnu': 1, 'oru': 1, 'rendu': 2, 'irandu': 2, 'moonu': 3, 'naalu': 4, 'naangu': 4, 'anju': 5, 'ainju': 5, 'aaru': 6, 'ezhu': 7, 'ettu': 8, 'onbadhu': 9, 'onpathu': 9, 'pathu': 10,
  // Transliterated Hindi
  'ek': 1, 'do': 2, 'teen': 3, 'char': 4, 'paanch': 5, 'panch': 5, 'cheh': 6, 'che': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'das': 10,
  
  'couple': 2, 'dozen': 12, 'half': 0.5,
  'a': 1, 'an': 1,
};

// Canonical units map with native inflections
const CANONICAL_UNITS = {
  // kg
  'kilograms': 'kg', 'kilogram': 'kg', 'kgs': 'kg', 'kg': 'kg', 'kilos': 'kg', 'kilo': 'kg',
  'கிலோகிராம்': 'kg', 'கிலோவை': 'kg', 'கிலோக்கள்': 'kg', 'கிலோ': 'kg',
  'किलोग्राम': 'kg', 'किलो': 'kg',
  
  // litre
  'litres': 'litre', 'litre': 'litre', 'liters': 'litre', 'liter': 'litre', 'l': 'litre',
  'லிட்டரை': 'litre', 'லிட்டர்கள்': 'litre', 'லிட்டர்': 'litre',
  'लीटर': 'litre',
  
  // packet
  'packets': 'packet', 'packet': 'packet', 'packs': 'packet', 'pack': 'packet',
  'பாக்கெட்டை': 'packet', 'பாக்கெட்டுகள்': 'packet', 'பாக்கெட்': 'packet',
  'पैकेटों': 'packet', 'पैकेट': 'packet',
  
  // bottle
  'bottles': 'bottle', 'bottle': 'bottle',
  'பாட்டிலை': 'bottle', 'பாட்டில்கள்': 'bottle', 'பாட்டில்': 'bottle',
  'बोतलों': 'bottle', 'बोतल': 'bottle',
  
  // gram
  'grams': 'gram', 'gram': 'gram', 'g': 'gram',
  'கிராமை': 'gram', 'கிராம்கள்': 'gram', 'கிராம்': 'gram',
  'ग्राम': 'gram',
  
  // box
  'boxes': 'box', 'box': 'box', 'பெட்டி': 'box', 'डिब्बा': 'box',
  
  // piece
  'pieces': 'piece', 'piece': 'piece', 'pcs': 'piece',
  'பீஸ்': 'piece', 'पीस': 'piece',
  
  // loaf
  'loaves': 'loaf', 'loaf': 'loaf',
  
  // dozen
  'dozens': 'dozen', 'dozen': 'dozen', 'दर्जन': 'dozen',
};



// Map of common product aliases
const ALIAS_MAP = {
  // Whole Milk 1L
  'milk': 'prod-8',
  'whole milk': 'prod-8',
  'fresh milk': 'prod-8',
  'full cream milk': 'prod-8',
  'dairy': 'prod-8',
  'दूध': 'prod-8',
  'doodh': 'prod-8',
  'dudh': 'prod-8',
  'பால்': 'prod-8',
  'paal': 'prod-8',
  'paalai': 'prod-8',
  'பாலை': 'prod-8',
  
  // Organic Apples
  'apple': 'prod-1',
  'apples': 'prod-1',
  'organic apple': 'prod-1',
  'organic apples': 'prod-1',
  'fruit': 'prod-1',
  'red apple': 'prod-1',
  'सेब': 'prod-1',
  'seb': 'prod-1',
  'ஆப்பிள்': 'prod-1',
  'ஆப்பிளை': 'prod-1',
  
  // Honeycrisp Apples
  'honeycrisp': 'prod-2',
  'honey crisp': 'prod-2',
  
  // Fresh Bananas
  'banana': 'prod-3',
  'bananas': 'prod-3',
  'केला': 'prod-3',
  'kela': 'prod-3',
  'வாழைப்பழம்': 'prod-3',
  'வாழை': 'prod-3',
  'valapalam': 'prod-3',
  'vaalaipalam': 'prod-3',
  
  // Fresh Oranges
  'orange': 'prod-4',
  'oranges': 'prod-4',
  'संतरा': 'prod-4',
  'santhara': 'prod-4',
  'ஆரஞ்சு': 'prod-4',
  
  // Strawberries
  'strawberry': 'prod-5',
  'strawberries': 'prod-5',
  'ஸ்ட்ராபெரி': 'prod-5',
  'ஸ்ட்ராபெர்ரி': 'prod-5',
  'स्ट्रॉबेरी': 'prod-5',
  
  // Fresh Tomatoes
  'tomato': 'prod-6',
  'tomatoes': 'prod-6',
  'टमाटर': 'prod-6',
  'tamatar': 'prod-6',
  'தக்காளி': 'prod-6',
  'thakkali': 'prod-6',
  'தண்ணீரை': 'prod-15',
  
  // Organic Spinach
  'spinach': 'prod-7',
  'leafy greens': 'prod-7',
  'पालक': 'prod-7',
  'palak': 'prod-7',
  'கீரை': 'prod-7',
  'keerai': 'prod-7',
  
  // Mineral Water 1L
  'water': 'prod-15',
  'mineral water': 'prod-15',
  'bottled water': 'prod-15',
  'पानी': 'prod-15',
  'paani': 'prod-15',
  'pani': 'prod-15',
  'தண்ணீர்': 'prod-15',
  'தண்ணி': 'prod-15',
  'thanni': 'prod-15',
  'thanneer': 'prod-15',
  
  // Spring Water 2L
  'spring water': 'prod-16',
  
  // Orange Juice
  'juice': 'prod-17',
  'orange juice': 'prod-17',
  'जूस': 'prod-17',
  'சாறு': 'prod-17',
  
  // Green Tea
  'tea': 'prod-18',
  'green tea': 'prod-18',
  'चाय': 'prod-18',
  'chai': 'prod-18',
  'தேநீர்': 'prod-18',
  'theaneer': 'prod-18',
  
  // Cold Brew Coffee
  'coffee': 'prod-19',
  'cold brew': 'prod-19',
  'कॉफ़ी': 'prod-19',
  'காபி': 'prod-19',
  'kaapi': 'prod-19',
  
  // Sourdough Bread
  'bread': 'prod-20',
  'sourdough': 'prod-20',
  'ரொட்டி': 'prod-20',
  'ब्रेड': 'prod-20',
  'roti': 'prod-20',
  
  // Whole Wheat Bread
  'wheat bread': 'prod-21',
  'brown bread': 'prod-21',
  'whole wheat bread': 'prod-21',
  
  // Potato Chips
  'chips': 'prod-23',
  'potato chips': 'prod-23',
  'चिप्स': 'prod-23',
  
  // Dark Chocolate
  'chocolate': 'prod-24',
  'dark chocolate': 'prod-24',
  'चॉकलेट': 'prod-24',
  'chocolate ah': 'prod-24',
  'சாக்லேட்டை': 'prod-24',
  
  // Roasted Almonds
  'almonds': 'prod-25',
  'roasted almonds': 'prod-25',
  'बादाम': 'prod-25',
  'badam': 'prod-25',
  'பாதாம்': 'prod-25',
  
  // Royal Basmati Rice
  'rice': 'prod-26',
  'basmati rice': 'prod-26',
  'चावल': 'prod-26',
  'chawal': 'prod-26',
  'அரிசி': 'prod-26',
  'arisi': 'prod-26',
  'அரிசியை': 'prod-26',
  
  // Extra Virgin Olive Oil
  'oil': 'prod-27',
  'olive oil': 'prod-27',
  'cooking oil': 'prod-27',
  'तेल': 'prod-27',
  'எண்ணெய்': 'prod-27',
  'ennai': 'prod-27',
  'tel': 'prod-27',
  
  // Penne Pasta
  'pasta': 'prod-28',
  'penne': 'prod-28',
  'penne pasta': 'prod-28',
  'पास्ता': 'prod-28',
  
  // Colgate Toothpaste
  'toothpaste': 'prod-29',
  'colgate': 'prod-29',
  'colgate toothpaste': 'prod-29',
  'பற்பசை': 'prod-29',
  '소ப்பை': 'prod-31',
  'सोப்பை': 'prod-31',
  'टूथपेस्ट': 'prod-29',
  
  // Sensodyne
  'sensodyne': 'prod-30',
  
  // Dove Soap
  'soap': 'prod-31',
  'dove': 'prod-31',
  'dove soap': 'prod-31',
  'साबुन': 'prod-31',
  'sabun': 'prod-31',
  'சோப்பு': 'prod-31',
  'soppu': 'prod-31',
  
  // Shampoo
  'shampoo': 'prod-32',
  'head and shoulders': 'prod-32',
  'शैम्पू': 'prod-32',
  
  // Paper Towels
  'paper towel': 'prod-33',
  'paper towels': 'prod-33',
  
  // Dish Soap
  'dish soap': 'prod-34',
  'dishwash': 'prod-34',
  
  // Laundry Detergent
  'detergent': 'prod-35',
  'laundry detergent': 'prod-35',
  
  // Royal Toor Dal
  'toor dal': 'prod-36',
  'tuvar dal': 'prod-36',
  'arhar dal': 'prod-36',
  'dal': 'prod-36',
  'dall': 'prod-36',
  'pulses': 'prod-36',
  'daal': 'prod-36',
  'dhal': 'prod-36',
  'துவரம் பருப்பு': 'prod-36',
  'துவரம்பருப்பு': 'prod-36',
  'thuvaram paruppu': 'prod-36',
  'thuvaram parupu': 'prod-36',
  'तूर दाल': 'prod-36',
  'अरहर दाल': 'prod-36',
  'दाल': 'prod-36',
  'பருப்பை': 'prod-36',
  'துவரம்பருப்பை': 'prod-36',
  'துவரம் பருப்பை': 'prod-36',
};

// Clean text: lowercase, remove punctuation except decimals, trim whitespace
export function normalizeText(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/[.,?!;:()'"]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Detect primary language / dialect from text
 * @param {string} text
 * @returns {string} Detected locale/language tag
 */
export function detectLanguage(text) {
  if (!text) return 'en';
  // Check Tamil Unicode block
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  // Check Devanagari Unicode block
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  
  // Transliteration detection based on vocabulary
  const normalized = text.toLowerCase();
  const tamilTransWords = [
    'vendam', 'venum', 'paal', 'thanni', 'arisi', 'thuvaram', 'irundhu', 
    'serkkavum', 'pannu', 'ah', 'rendu', 'oru', 'onnu', 'arisi', 'thannier', 'thanneer'
  ];
  const hindiTransWords = [
    'chawal', 'doodh', 'paani', 'chahiye', 'hata', 'jodo', 'nahin', 'nahi', 
    'ek', 'do', 'teen', 'char', 'paanch', 'seb', 'pani'
  ];
  
  const tokens = normalized.split(/\s+/);
  let taCount = 0;
  let hiCount = 0;
  
  for (const token of tokens) {
    if (tamilTransWords.includes(token)) taCount++;
    if (hindiTransWords.includes(token)) hiCount++;
  }
  
  if (taCount > 0 && taCount >= hiCount) return 'ta-trans';
  if (hiCount > 0 && hiCount > taCount) return 'hi-trans';
  
  return 'en';
}

/**
 * Detect voice intent from text and language context
 * @param {string} text
 * @param {string} language
 * @returns {string} Intent tag
 */
export function detectIntent(text) {
  const normalized = text.toLowerCase();
  
  // 1. CLEAR Intent
  const clearPatterns = [
    'clear all', 'clear list', 'clear shopping list', 'delete all', 'empty list', 'empty shopping list',
    'लिस्ट साफ', 'सभी सामान हटा', 'எல்லாவற்றையும் அழி', 'ஷாப்பிங் லிஸ்டை அழி',
    'clear kar', 'clear pannu'
  ];
  if (clearPatterns.some(p => normalized.includes(p))) {
    return 'CLEAR';
  }
  
  // 2. VIEW_LIST Intent
  const viewPatterns = [
    'show my list', 'view my list', 'what\'s on my list', 'show the items', 'open list',
    'பட்டியலை காட்டு', 'லிஸ்ட் காட்டு', 'मेरी लिस्ट दिखाओ', 'सामान दिखाओ',
    'list dikhao', 'list show', 'list ah kaatu'
  ];
  if (viewPatterns.some(p => normalized.includes(p))) {
    return 'VIEW_LIST';
  }
  
  // 3. MODIFY Intent
  const modifyKeywords = [
    'change', 'update', 'set to', 'modify', 'make',
    'मात्रा', 'कर दो', 'करें',
    'ஆக மாற்று', 'மாற்றவும்', 'அளவு'
  ];
  const modifyRegex = /\b(?:change|update|set|modify|make)\b/i;
  if (modifyRegex.test(normalized) || modifyKeywords.some(w => normalized.includes(w))) {
    return 'MODIFY';
  }
  
  // 4. REMOVE Intent
  const negationOfRemove = /don't\s+remove|do\s+not\s+remove|hatao\s+mat|hatao\s+math|hatana\s+mat|நீக்க\s+வேண்டாம்/i;
  if (negationOfRemove.test(normalized)) {
    return 'UNKNOWN';
  }
  
  const removeRegex = /off\s+(?:my\s+|the\s+)?(?:shopping\s+)?list|from\s+(?:my\s+|the\s+)?(?:shopping\s+)?list/i;
  const removePatterns = [
    'remove', 'delete', 'drop', 'discard', 'take off', 'take out', 'get rid of', 'cancel',
    'don\'t buy', 'don\'t need', 'do not need', 'don\'t want', 'do not want', 'no more',
    'நீக்கு', 'அகற்று', 'வேண்டாம்', 'நீக்கவும்', 'எடுத்து விடு', 'வாங்க வேண்டாம்',
    'हटाएं', 'हटाओ', 'हटा दो', 'निकालें', 'नहीं चाहिए', 'मत खरीदो', 'जरूरत नहीं है',
    'hata do', 'hatao', 'nikal', 'nahi chahiye', 'nahi chahie', 'mat kharido', 'remove kar',
    'vendam', 'remove pannu', 'delete pannu', 'cancel pannu', 'eduthu vidu'
  ];
  
  if (removeRegex.test(normalized) || removePatterns.some(p => normalized.includes(p) || normalized.endsWith('வேண்டாம்') || normalized.endsWith('vendam'))) {
    return 'REMOVE';
  }
  
  // 5. SEARCH Intent
  const searchPrefixes = [
    'find', 'search', 'show', 'look for', 'locate', 'filter', 'where is', 'display',
    'ढूंढें', 'खोजें', 'दिखाएं', 'खोजो', 'ढूंढो',
    'தேடு', 'காட்டு',
    'khojo', 'dhoondho', 'kaatu'
  ];
  if (searchPrefixes.some(p => normalized.startsWith(p) || normalized.includes(' ' + p) || normalized.endsWith(p))) {
    return 'SEARCH';
  }
  
  // 6. ADD Intent
  const addPatterns = [
    'add', 'buy', 'need', 'want', 'get', 'purchase', 'include', 'put', 'bring',
    'जोड़ें', 'चाहिए', 'खरीदें', 'लाओ', 'डालो',
    'சேர்', 'வேண்டும்', 'வாங்கு', 'சேர்க்கவும்',
    'jodo', 'add kar', 'add karo', 'le aao', 'vanganum', 'venum'
  ];
  if (addPatterns.some(p => normalized.includes(p))) {
    return 'ADD';
  }
  
  return 'DEFAULT_ADD';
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
  const words = Object.keys(NUMBER_WORDS).sort((a, b) => b.length - a.length);
  for (const word of words) {
    const isLatin = /^[a-z0-9\s]+$/i.test(word);
    let regex;
    if (isLatin) {
      regex = new RegExp(`\\b${word}\\b`, 'i');
    } else {
      const escaped = word.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      regex = new RegExp(`(?:^|\\s|[.,?!;:]|\\b)${escaped}(?=$|\\s|[.,?!;:]|\\b)`, 'g');
    }
    
    if (regex.test(cleaned)) {
      const quantity = NUMBER_WORDS[word];
      cleaned = cleaned.replace(regex, ' ').replace(/\s+/g, ' ').trim();
      return { quantity, cleanedText: cleaned };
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
  const unitKeys = Object.keys(CANONICAL_UNITS).sort((a, b) => b.length - a.length);
  
  for (const key of unitKeys) {
    const isLatin = /^[a-z0-9\s]+$/i.test(key);
    let regex;
    if (isLatin) {
      regex = new RegExp(`\\b${key}(?:\\s+of)?\\b`, 'i');
    } else {
      const escaped = key.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      regex = new RegExp(`(?:^|\\s|[.,?!;:]|\\b)${escaped}(?:\\s+of)?(?=$|\\s|[.,?!;:]|\\b)`, 'g');
    }
    
    if (regex.test(cleaned)) {
      const matchedUnit = CANONICAL_UNITS[key];
      cleaned = cleaned.replace(regex, ' ').replace(/\s+/g, ' ').trim();
      return { unit: matchedUnit, cleanedText: cleaned };
    }
  }

  return { unit: null, cleanedText: cleaned };
}

/**
 * Extract price constraints (minPrice, maxPrice) from search phrases
 */
export function extractPriceConstraints(text) {
  let cleaned = text;

  const betweenMatch = cleaned.match(/(?:between|from)\s+\$?(\d+(?:\.\d+)?)\s+(?:and|to)\s+\$?(\d+(?:\.\d+)?)(?:\s+(?:dollars|bucks|rupees|rs|usd))?/i);
  if (betweenMatch) {
    const minPrice = parseFloat(betweenMatch[1]);
    const maxPrice = parseFloat(betweenMatch[2]);
    cleaned = cleaned.replace(betweenMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { minPrice, maxPrice, cleanedText: cleaned };
  }

  const underMatch = cleaned.match(/(?:under|below|less\s+than)\s+[₹$]?(\d+(?:\.\d+)?)(?:\s+(?:dollars|bucks|rupees|rupee|rs|inr|usd))?/i);
  if (underMatch) {
    const maxPrice = parseFloat(underMatch[1]);
    cleaned = cleaned.replace(underMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { minPrice: null, maxPrice, cleanedText: cleaned };
  }

  const overMatch = cleaned.match(/(?:above|over|more\s+than)\s+[₹$]?(\d+(?:\.\d+)?)(?:\s+(?:dollars|bucks|rupees|rupee|rs|inr|usd))?/i);
  if (overMatch) {
    const minPrice = parseFloat(overMatch[1]);
    cleaned = cleaned.replace(overMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { minPrice, maxPrice: null, cleanedText: cleaned };
  }

  return { minPrice: null, maxPrice: null, cleanedText: cleaned };
}

/**
 * Extract brand name from catalog brands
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
 * Match normalized product phrase to a catalog item
 * @param {string} productPhrase
 * @returns {Object|null}
 */
export function matchProduct(productPhrase) {
  if (!productPhrase) return null;
  
  let clean = productPhrase.toLowerCase().trim();
  
  // Strip common Tamil/Hindi/Transliterated trailing particles & suffixes
  const particles = ['இருந்து', 'இலிருந்து', 'களை', 'கள்', 'க்கு', 'லாக', 'ஆக', 'ஐ', 'இல்'];
  for (const suffix of particles) {
    if (clean.endsWith(suffix) && clean.length > suffix.length) {
      clean = clean.slice(0, -suffix.length);
    }
  }
  
  clean = clean
    .replace(/\s+(?:ah|la|se|ko|irundhu|mein|ki|ka|ke)$/g, '')
    .trim();

  // 1. Direct Alias Map check
  if (ALIAS_MAP[clean]) {
    const prodId = ALIAS_MAP[clean];
    const found = PRODUCTS.find(p => p.id === prodId);
    if (found) return found;
  }
  
  // 2. Substring or inclusion check inside Alias Map
  const sortedAliases = Object.keys(ALIAS_MAP).sort((a, b) => b.length - a.length);
  for (const alias of sortedAliases) {
    if (clean === alias || clean.startsWith(alias + ' ') || clean.endsWith(' ' + alias) || clean.includes(' ' + alias + ' ')) {
      const prodId = ALIAS_MAP[alias];
      const found = PRODUCTS.find(p => p.id === prodId);
      if (found) return found;
    }
  }

  // 3. Fallback to existing search match engine
  return findBestProductMatch(clean);
}

/**
 * Main deterministic command parser function.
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

  // Remove polite prefixes
  const fillerPrefixes = [
    /^(please|can you|could you|would you|kindly|hey|hello|assistant)\s+/i,
    /^(i need to|i'd like to|i would like to|i want to|i wanna|let's|lets)\s+/i,
  ];
  for (const prefix of fillerPrefixes) {
    normalized = normalized.replace(prefix, '').trim();
  }

  // Clean common native particles at start
  normalized = normalized
    .replace(/^(எனக்கு|எனக்கு\s+|मुझे|मुझे\s+)/g, '')
    .trim();

  const language = detectLanguage(normalized);
  let intent = detectIntent(normalized);

  let quantity = null;
  let unit = null;
  let productPhrase = normalized;

  if (intent !== 'SEARCH' && intent !== 'CLEAR' && intent !== 'VIEW_LIST') {
    let { quantity: q, cleanedText: textAfterQty } = extractQuantity(normalized);
    quantity = q;
    let { unit: u, cleanedText: textAfterUnit } = extractUnit(textAfterQty);
    unit = u;
    productPhrase = textAfterUnit;
  }

  if (intent === 'CLEAR') {
    return {
      intent: 'CLEAR',
      rawText,
      language,
      message: 'Cleared all items from shopping list',
    };
  }
  
  if (intent === 'VIEW_LIST') {
    return {
      intent: 'VIEW_LIST',
      rawText,
      language,
      message: 'Showing your shopping list',
    };
  }

  if (intent === 'MODIFY') {
    productPhrase = productPhrase
      .replace(/\s+(?:quantity|qty|to|as)\s+\d+/i, '')
      .replace(/\b(?:change|make|update|set|modify)\b/gi, '')
      .replace(/(?:की मात्रा|मात्रा|कर दो|करें|ஆக மாற்று|மாற்றவும்|அளவு)/g, '')
      .trim();

    const matchedProduct = matchProduct(productPhrase);
    const finalQty = quantity || 1;
    const finalName = matchedProduct ? matchedProduct.name : capitalizeWords(productPhrase);

    return {
      intent: 'MODIFY',
      rawText,
      language,
      item: finalName,
      quantity: finalQty,
      unit: unit || matchedProduct?.unit || 'unit',
      productId: matchedProduct?.id || null,
      category: matchedProduct?.category || 'General',
      matchedProduct,
      message: `Changed ${finalName} quantity to ${finalQty}`,
    };
  }

  if (intent === 'REMOVE') {
    productPhrase = productPhrase
      .replace(/\b(?:remove|delete|drop|discard|cancel)\b/gi, '')
      .replace(/\b(?:take\s+off|take\s+out|get\s+rid\s+of)\b/gi, '')
      .replace(/\s+from\s+(?:my\s+|the\s+)?(?:shopping\s+)?list$/i, '')
      .replace(/\s+off\s+(?:my\s+|the\s+)?(?:shopping\s+)?list$/i, '')
      .replace(/(?:நீக்கு|அகற்று|வேண்டாம்|நீக்கவும்|எடுத்து விடு|வாங்க வேண்டாம்)/g, '')
      .replace(/(?:हटाएं|हटाओ|हटा दो|निकालें|नहीं चाहिए|मत खरीदो|जरूरत नहीं है)/g, '')
      .replace(/(?:hata do|hatao|nikal|nahi chahiye|nahi chahie|mat kharido|remove kar|vendam|remove pannu|delete pannu|cancel pannu|eduthu vidu)/g, '')
      .replace(/\b(?:from|off|out|of|se|la|irundhu|ah)\b/gi, '')
      .trim();

    const matchedProduct = matchProduct(productPhrase);
    const finalName = matchedProduct ? matchedProduct.name : capitalizeWords(productPhrase);

    return {
      intent: 'REMOVE',
      rawText,
      language,
      item: finalName,
      quantity: quantity || null,
      unit: unit || matchedProduct?.unit || null,
      productId: matchedProduct?.id || null,
      matchedProduct,
      message: `Removed ${finalName} from your list`,
    };
  }

  if (intent === 'SEARCH') {
    const { minPrice, maxPrice, cleanedText: priceCleaned } = extractPriceConstraints(productPhrase);
    const { brand, cleanedText: brandCleaned } = extractBrand(priceCleaned);

    let queryTerm = brandCleaned
      .replace(/\b(?:find|search|show|look\s+for|locate|filter|where\s+is|display)\b/gi, '')
      .replace(/(?:ढूंढें|खोजें|दिखाएं|தேடு|காட்டு|khojo|dhoondho|kaatu)/g, '')
      .replace(/\b(?:me|some|all|the|for)\b/gi, '')
      .trim();

    return {
      intent: 'SEARCH',
      rawText,
      language,
      query: queryTerm || brand || 'products',
      brand: brand || null,
      minPrice,
      maxPrice,
      message: `Searching for ${queryTerm || brand || 'matching items'}`,
    };
  }

  // ADD Intent
  productPhrase = productPhrase
    .replace(/\b(?:add|need|buy|get|purchase|include|put|bring)\b/gi, '')
    .replace(/\b(?:i\s+need|i\s+want\s+to\s+buy|i\s+want|we\s+need)\b/gi, '')
    .replace(/(?:जोड़ें|चाहिए|खरीदें|சேர்|வேண்டும்|ஜோடோ|add kar|add karo|le aao)/g, '')
    .replace(/\s+(?:to|into|in)\s+(?:my\s+|the\s+)?(?:shopping\s+)?list$/i, '')
    .replace(/\b(?:to|into|in|of|se|la|ah)\b/gi, '')
    .trim();

  if (!productPhrase) {
    productPhrase = normalized;
  }

  const matchedProduct = matchProduct(productPhrase);
  
  if (intent === 'DEFAULT_ADD' && !matchedProduct) {
    return {
      intent: 'UNKNOWN',
      rawText,
      language,
      message: `I couldn't understand that command.`,
      suggestion: "Try saying 'Add milk' or 'Find toothpaste under $5'.",
    };
  }

  const finalQty = quantity || 1;
  const finalUnit = unit || matchedProduct?.unit || 'unit';
  const finalName = matchedProduct ? matchedProduct.name : capitalizeWords(productPhrase);

  const formattedQty = finalQty > 1 ? `${finalQty} ` : '';
  const formattedUnit = (unit && finalQty > 1) ? `${unit} of ` : (unit ? `${unit} ` : '');

  return {
    intent: 'ADD',
    rawText,
    language,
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

function capitalizeWords(str) {
  if (!str) return '';
  return str
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
