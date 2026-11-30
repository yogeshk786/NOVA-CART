import Product from '../models/Product.js';
import Order from '../models/Order.js';
import ChatHistory from '../models/ChatHistory.js';
import env from '../config/env.js';
import { getOpenAIClient } from '../config/openai.js';
import logger from '../utils/logger.js';

const STORE_POLICIES = {
  returnPolicy:
    'We offer a 30-day return policy on unused items in original packaging. Refunds are processed within 5-7 business days.',
  shippingPolicy:
    'Standard shipping takes 3-5 business days. Free shipping is available on orders over ₹500.',
  orderHelp:
    'To place an order: 1) Browse our catalog and add items to your cart, 2) Open your cart and click Checkout, 3) Enter your shipping address and complete payment.',
};

const PRODUCT_FIELDS = '_id name price category stock description imageUrl';

const FALLBACK_MESSAGE =
  'Our AI assistant is temporarily unavailable. You can still browse our product catalog, check your cart, or view your orders from your account.';

const STOP_WORDS = new Set([
  'show',
  'me',
  'products',
  'product',
  'matching',
  'find',
  'search',
  'for',
  'need',
  'want',
  'looking',
  'buy',
  'get',
  'some',
  'top',
  'best',
  'compare',
  'cool',
  'nice',
  'good',
  'great',
  'awesome',
  'stylish',
  'wtf',
  'hey',
  'hi',
  'hello',
  'please',
  'pls',
  'a',
  'an',
  'the',
  'with',
  'under',
  'below',
  'in',
  'of',
  'one',
  'first',
  'second',
  'third',
  'both',
  'those',
  'that',
  'it',
]);

export function isMeaninglessInput(message) {
  if (typeof message !== 'string') return true;
  const trimmed = message.trim();
  if (trimmed.length < 2) return true;
  const alnumCount = (trimmed.match(/[a-zA-Z0-9]/g) || []).length;
  return alnumCount < 2;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeToken(word) {
  const clean = String(word || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
  if (!clean || clean.length < 2 || STOP_WORDS.has(clean)) return '';
  if (clean.endsWith('es') && clean.length > 5) return clean.slice(0, -2);
  if (clean.endsWith('s') && !clean.endsWith('ss') && clean.length > 4) return clean.slice(0, -1);
  return clean;
}

function tokenizeKeywords(rawKeywords = [], fallbackText = '') {
  const combined = [
    ...(Array.isArray(rawKeywords) ? rawKeywords : []),
    ...String(fallbackText || '').split(/[\s,]+/),
  ];

  const tokens = combined.map(normalizeToken).filter(Boolean);
  return [...new Set(tokens)].slice(0, 6);
}

function rankProductsByRelevance(products = [], tokens = []) {
  if (!Array.isArray(products) || products.length <= 1 || tokens.length === 0) {
    return products;
  }

  return [...products]
    .map((product) => {
      const nameLower = String(product.name || '').toLowerCase();
      const catLower = String(product.category || '').toLowerCase();
      const descLower = String(product.description || '').toLowerCase();

      let score = 0;
      for (const token of tokens) {
        if (nameLower.includes(token)) score += 10;
        if (catLower.includes(token)) score += 6;
        if (descLower.includes(token)) score += 2;
      }
      return { product, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price)
    .map((entry) => entry.product);
}

function extractJsonObject(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');
  const match = cleaned.match(/\{[\s\S]*\}/);
  return JSON.parse(match ? match[0] : cleaned || '{}');
}

function cleanReplyText(text) {
  return String(text || '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractLastShownProducts(history = []) {
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const entry = history[i];
    if (entry?.role === 'assistant' && Array.isArray(entry.products) && entry.products.length > 0) {
      return entry.products;
    }
  }
  return [];
}

function resolveOrdinalIndexes(message, count) {
  const lower = String(message || '').toLowerCase();
  if (/\b(both|all of them|these two|those two)\b/.test(lower)) {
    return Array.from({ length: Math.min(count, 4) }, (_, idx) => idx);
  }
  const indexes = [];
  if (/\b(first|1st|#1)\b/.test(lower) && count >= 1) indexes.push(0);
  if (/\b(second|2nd|#2)\b/.test(lower) && count >= 2) indexes.push(1);
  if (/\b(third|3rd|#3)\b/.test(lower) && count >= 3) indexes.push(2);
  if (/\b(fourth|4th|#4|last)\b/.test(lower) && count >= 1) indexes.push(count - 1);
  return [...new Set(indexes)];
}

async function classifyIntent(openai, message, history = []) {
  const recentHistory = history.slice(-6).map((m) => {
    const shownNames =
      Array.isArray(m.products) && m.products.length > 0
        ? ` [Shown products: ${m.products.map((p, idx) => `#${idx + 1} ${p.name}`).join(', ')}]`
        : '';
    return {
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: `${String(m.content || '').slice(0, 300)}${shownNames}`,
    };
  });

  const completion = await openai.chat.completions.create({
    model: env.openaiModel,
    temperature: 0,
    messages: [
      {
        role: 'system',
        content: `You are an intent classifier for an e-commerce store assistant.
Return ONLY a JSON object with these fields:
{
  "intent": "product_availability" | "product_search" | "product_details" | "cheapest_product" | "categories" | "add_to_cart" | "remove_from_cart" | "update_cart_quantity" | "clear_cart" | "build_bundle" | "compare_products" | "low_stock" | "order_status" | "cancel_order" | "cart_info" | "account_info" | "store_policy" | "help" | "unclear",
  "productName": string | null,
  "compareTerms": string[],
  "keywords": string[],
  "category": string | null,
  "maxPrice": number | null,
  "minPrice": number | null,
  "quantity": number,
  "stockThreshold": number,
  "storeWideOrders": boolean,
  "usesPreviousContext": boolean
}
Rules:
- Correct spelling typos in productName, category, and keywords (e.g., "glases" -> "glasses", "sneekers" -> "sneakers", "hedphones" -> "headphones").
- Strip slang and filler adjectives ("wtf", "cool", "nice", "good", "awesome") from keywords and productName.
- If the user refers to previously shown items ("the first one", "second one", "add both", "compare those two", "tell me more about it"), set "usesPreviousContext": true and resolve the productName/compareTerms from the recent conversation history.
- "Add [product] to cart" / "Buy [product]" / "Add the second one" -> add_to_cart (extract productName & quantity, default 1)
- "Remove [product] from cart" / "Delete [product]" -> remove_from_cart (extract productName)
- "Change [product] quantity to [N]" / "Make it [N] [product]" -> update_cart_quantity (extract productName & quantity)
- "Clear my cart" / "Empty cart" -> clear_cart
- ANY request containing "build", "bundle", "setup", "kit", "combo", or "gift ideas" with a budget -> build_bundle (extract keywords, category, maxPrice)
- "Compare [A] vs [B]" / "Compare top [category]" / "Compare those two" -> compare_products (extract names into compareTerms)
- "Low stock items" / "What needs restocking?" -> low_stock (extract stockThreshold, default 15)
- "Is [product] in stock?" -> product_availability
- ANY product request like "need sneaker", "looking for watch", "glasses", "show me [category] under [price]" -> product_search
- "Tell me about [product]" / "More details on the first one" -> product_details
- "What's the cheapest [category/product]?" -> cheapest_product
- "What do you sell?" / "What categories?" -> categories
- "Cancel my order" / "Cancel last order" -> cancel_order
- Any question about orders, order status, order count, or delivered/shipped/processing orders -> order_status
- Any question about items in the shopping cart -> cart_info
- Any question about the logged-in user's account, name, email, or role -> account_info
- "return policy" / "shipping policy" -> store_policy
- "How do I place an order?" -> help
- Only use "unclear" for gibberish or completely unrelated topics`,
      },
      ...recentHistory,
      { role: 'user', content: message },
    ],
  });

  const raw = completion.choices?.[0]?.message?.content || '{}';
  const parsed = extractJsonObject(raw);

  if (/\b(build|bundle|setup|kit|combo)\b/i.test(message) && parsed.intent === 'product_search') {
    parsed.intent = 'build_bundle';
  }

  if (parsed.intent === 'unclear') {
    const tokens = tokenizeKeywords([], message);
    if (tokens.length > 0) {
      parsed.intent = 'product_search';
      parsed.keywords = tokens;
    }
  }

  return parsed;
}

async function selectSmartBundle(openai, userMessage, candidates, maxPrice) {
  const completion = await openai.chat.completions.create({
    model: env.openaiModel,
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content: `You are a shopping bundle curator. Pick 2 to 4 complementary IN-STOCK products from the provided list whose combined price is <= ${maxPrice || 999999}.
Return ONLY JSON: { "selectedIds": ["id1", "id2"], "summary": "Short 1-2 sentence explanation of why these items pair well together." }`,
      },
      {
        role: 'user',
        content: `Request: "${userMessage}"\nBudget: ₹${maxPrice || 'No strict limit'}\nAvailable Products:\n${JSON.stringify(
          candidates.map((p) => ({
            id: String(p._id),
            name: p.name,
            price: p.price,
            category: p.category,
            description: p.description,
          }))
        )}`,
      },
    ],
  });

  const parsed = extractJsonObject(completion.choices?.[0]?.message?.content || '{}');
  const idSet = new Set(parsed.selectedIds || []);
  const picked = candidates.filter((p) => idSet.has(String(p._id)));

  const budgeted = [];
  let running = 0;
  const pool = picked.length > 0 ? picked : candidates;
  for (const item of pool) {
    if (!maxPrice || running + item.price <= maxPrice) {
      budgeted.push(item);
      running += item.price;
    }
    if (budgeted.length >= 4) break;
  }

  const finalItems = budgeted.length > 0 ? budgeted : candidates.slice(0, 2);
  const totalPrice = Math.round(finalItems.reduce((sum, p) => sum + p.price, 0) * 100) / 100;

  return {
    items: finalItems,
    totalPrice,
    budget: maxPrice || null,
    summary:
      parsed.summary ||
      `Here is a curated ${finalItems.length}-item setup totaling ₹${totalPrice.toLocaleString('en-IN')}. Click below to add the entire bundle to your cart!`,
  };
}

async function queryDatabaseForIntent(openai, parsed, userMessage, user, cartItems = [], history = []) {
  const {
    intent,
    productName,
    compareTerms = [],
    keywords = [],
    category,
    maxPrice,
    minPrice,
    quantity = 1,
    stockThreshold = 15,
    storeWideOrders,
  } = parsed;

  const previousProducts = extractLastShownProducts(history);
  const ordinalIndexes = resolveOrdinalIndexes(userMessage, previousProducts.length);

  switch (intent) {
    case 'add_to_cart': {
      if (ordinalIndexes.length > 0 && previousProducts.length > 0) {
        const chosen = ordinalIndexes.map((idx) => previousProducts[idx]).filter(Boolean);
        const freshDocs = await Product.find({ _id: { $in: chosen.map((p) => p._id) } })
          .select(PRODUCT_FIELDS)
          .lean();
        const inStock = freshDocs.filter((p) => p.stock > 0);
        if (inStock.length === 0) {
          return { type: 'direct', message: 'Sorry, the selected item(s) are currently out of stock.' };
        }
        if (inStock.length === 1) {
          const target = inStock[0];
          const safeQty = Math.min(Math.max(1, Number(quantity) || 1), target.stock);
          return {
            type: 'direct',
            message: `Added ${safeQty} × ${target.name} (₹${(target.price * safeQty).toLocaleString('en-IN')}) to your cart!`,
            products: [target],
            action: { type: 'ADD_TO_CART', product: target, quantity: safeQty },
          };
        }
        const total = inStock.reduce((s, p) => s + p.price, 0);
        return {
          type: 'direct',
          message: `Added ${inStock.map((p) => p.name).join(' and ')} (₹${total.toLocaleString('en-IN')} total) to your cart!`,
          products: inStock,
          action: { type: 'ADD_BUNDLE', products: inStock },
        };
      }

      const term = (productName || category || '').trim();
      if (!term) {
        return { type: 'clarify', message: 'Which product would you like me to add to your cart?' };
      }
      const regex = new RegExp(escapeRegex(term), 'i');
      const matches = await Product.find({ $or: [{ name: regex }, { description: regex }] })
        .select(PRODUCT_FIELDS)
        .limit(4)
        .lean();

      if (matches.length === 0) {
        return { type: 'direct', message: `Sorry, I couldn't find "${term}" in our catalog.` };
      }

      const target = matches[0];
      if (target.stock <= 0) {
        return {
          type: 'direct',
          message: `Sorry, ${target.name} is currently out of stock.`,
          products: [target],
        };
      }

      const safeQty = Math.min(Math.max(1, Number(quantity) || 1), target.stock);
      return {
        type: 'direct',
        message: `Added ${safeQty} × ${target.name} (₹${(target.price * safeQty).toLocaleString('en-IN')}) to your cart!`,
        products: [target],
        action: {
          type: 'ADD_TO_CART',
          product: target,
          quantity: safeQty,
        },
      };
    }

    case 'remove_from_cart': {
      const term = (productName || category || '').trim();
      if (!term) {
        return { type: 'clarify', message: 'Which item would you like me to remove from your cart?' };
      }
      const regex = new RegExp(escapeRegex(term), 'i');
      const inCart = (Array.isArray(cartItems) ? cartItems : []).find((item) =>
        regex.test(item.name || '')
      );
      if (!inCart) {
        return { type: 'direct', message: `I couldn't find "${term}" in your current shopping cart.` };
      }
      return {
        type: 'direct',
        message: `Removed ${inCart.name} from your cart.`,
        action: {
          type: 'REMOVE_FROM_CART',
          productId: inCart._id || inCart.productId,
          productName: inCart.name,
        },
      };
    }

    case 'update_cart_quantity': {
      const term = (productName || category || '').trim();
      const targetQty = Math.max(0, Number(quantity) || 1);
      const regex = term ? new RegExp(escapeRegex(term), 'i') : null;
      const inCart = (Array.isArray(cartItems) ? cartItems : []).find((item) =>
        regex ? regex.test(item.name || '') : true
      );
      if (!inCart) {
        return { type: 'direct', message: 'Your cart does not have a matching item to update.' };
      }
      return {
        type: 'direct',
        message:
          targetQty === 0
            ? `Removed ${inCart.name} from your cart.`
            : `Updated ${inCart.name} quantity to ${targetQty}.`,
        action: {
          type: targetQty === 0 ? 'REMOVE_FROM_CART' : 'UPDATE_CART_QUANTITY',
          productId: inCart._id || inCart.productId,
          productName: inCart.name,
          quantity: targetQty,
        },
      };
    }

    case 'clear_cart': {
      return {
        type: 'direct',
        message: 'Your shopping cart has been cleared.',
        action: { type: 'CLEAR_CART' },
      };
    }

    case 'build_bundle': {
      const filter = { stock: { $gt: 0 } };
      if (maxPrice !== null && maxPrice !== undefined) {
        filter.price = { $lte: Number(maxPrice) };
      }
      if (category) {
        const catRegex = new RegExp(escapeRegex(category.trim()), 'i');
        filter.$or = [{ category: catRegex }, { name: catRegex }, { description: catRegex }];
      } else {
        const cleanTokens = tokenizeKeywords(keywords);
        if (cleanTokens.length > 0) {
          const kwRegex = new RegExp(cleanTokens.map(escapeRegex).join('|'), 'i');
          filter.$or = [{ name: kwRegex }, { category: kwRegex }, { description: kwRegex }];
        }
      }

      let candidates = await Product.find(filter)
        .sort({ price: 1 })
        .select(PRODUCT_FIELDS)
        .limit(15)
        .lean();
      if (candidates.length === 0) {
        candidates = await Product.find({
          stock: { $gt: 0 },
          ...(maxPrice !== null && maxPrice !== undefined ? { price: { $lte: Number(maxPrice) } } : {}),
        })
          .sort({ price: 1 })
          .select(PRODUCT_FIELDS)
          .limit(12)
          .lean();
      }

      if (candidates.length === 0) {
        return {
          type: 'direct',
          message: `We don't have enough in-stock products under ₹${maxPrice} to build a bundle right now.`,
        };
      }

      const bundle = await selectSmartBundle(openai, userMessage, candidates, maxPrice);
      return {
        type: 'direct',
        message: bundle.summary,
        products: bundle.items,
        bundle,
      };
    }

    case 'compare_products': {
      let found = [];

      if (ordinalIndexes.length >= 2 && previousProducts.length >= 2) {
        const chosenIds = ordinalIndexes
          .slice(0, 3)
          .map((idx) => previousProducts[idx]?._id)
          .filter(Boolean);
        found = await Product.find({ _id: { $in: chosenIds } }).select(PRODUCT_FIELDS).lean();
      }

      const terms = compareTerms.filter(Boolean).slice(0, 3);
      if (found.length < 2 && terms.length >= 2) {
        const results = await Promise.all(
          terms.map((t) =>
            Product.findOne({
              $or: [
                { name: new RegExp(escapeRegex(t), 'i') },
                { category: new RegExp(escapeRegex(t), 'i') },
                { description: new RegExp(escapeRegex(t), 'i') },
              ],
            })
              .select(PRODUCT_FIELDS)
              .lean()
          )
        );
        const uniqueMap = new Map();
        results.filter(Boolean).forEach((item) => uniqueMap.set(String(item._id), item));
        found = [...uniqueMap.values()];
      }

      if (found.length < 2) {
        const tokens = tokenizeKeywords([...terms, ...keywords], category || productName || userMessage);
        if (tokens.length > 0) {
          const regex = new RegExp(tokens.map(escapeRegex).join('|'), 'i');
          found = await Product.find({
            $or: [{ name: regex }, { category: regex }, { description: regex }],
          })
            .sort({ price: -1 })
            .select(PRODUCT_FIELDS)
            .limit(2)
            .lean();
        }
      }

      if (found.length < 2) {
        return {
          type: 'clarify',
          message:
            'Please name at least two products you want me to compare (e.g., "Compare SonicPulse vs ChronoFit").',
          products: found,
        };
      }

      return {
        type: 'ai_format',
        data: { intent, products: found },
        products: found,
        comparison: { products: found },
      };
    }

    case 'low_stock': {
      if (!user || user.role !== 'admin') {
        return {
          type: 'direct',
          message: 'Low-stock inventory reports are restricted to store administrators.',
        };
      }
      const threshold = Number(stockThreshold) || 15;
      const lowItems = await Product.find({ stock: { $lte: threshold } })
        .sort({ stock: 1 })
        .select(PRODUCT_FIELDS)
        .limit(15)
        .lean();

      if (lowItems.length === 0) {
        return { type: 'direct', message: `All products have more than ${threshold} units in stock.` };
      }
      return {
        type: 'ai_format',
        data: { intent, threshold, products: lowItems },
        products: lowItems,
      };
    }

    case 'product_availability':
    case 'product_details': {
      if (ordinalIndexes.length === 1 && previousProducts[ordinalIndexes[0]]) {
        const target = await Product.findById(previousProducts[ordinalIndexes[0]]._id)
          .select(PRODUCT_FIELDS)
          .lean();
        if (target) {
          return { type: 'ai_format', data: { intent, products: [target] }, products: [target] };
        }
      }

      const term = (productName || category || '').trim();
      if (!term) {
        return { type: 'clarify', message: 'Which product would you like me to check?' };
      }
      const regex = new RegExp(escapeRegex(term), 'i');
      const matches = await Product.find({ $or: [{ name: regex }, { description: regex }] })
        .select(PRODUCT_FIELDS)
        .limit(6)
        .lean();

      if (matches.length === 0) {
        return {
          type: 'direct',
          message: `Sorry, we don't have ${term} in our catalog.`,
        };
      }

      if (matches.length > 1 && intent === 'product_availability') {
        return {
          type: 'direct',
          message: `I found ${matches.length} products matching "${term}". Check the cards below to add directly to your cart:`,
          products: matches,
        };
      }

      const primary = matches[0];
      if (intent === 'product_availability' && primary.stock === 0) {
        return {
          type: 'direct',
          message: `Unfortunately, ${primary.name} is currently out of stock.`,
          products: [primary],
        };
      }

      if (matches.length > 1 && intent === 'product_details') {
        return {
          type: 'direct',
          message: `I found ${matches.length} products matching "${term}". Select a product card below or ask about a specific one:`,
          products: matches,
        };
      }

      return { type: 'ai_format', data: { intent, products: matches }, products: matches };
    }

    case 'product_search': {
      const filter = {};
      const cleanTokens = tokenizeKeywords(keywords, `${category || ''} ${productName || ''}`);

      if (cleanTokens.length > 0) {
        const kwRegex = new RegExp(cleanTokens.map(escapeRegex).join('|'), 'i');
        filter.$or = [{ name: kwRegex }, { category: kwRegex }, { description: kwRegex }];
      } else if (category) {
        const regex = new RegExp(escapeRegex(category.trim()), 'i');
        filter.$or = [{ category: regex }, { name: regex }, { description: regex }];
      } else if (productName) {
        const regex = new RegExp(escapeRegex(productName.trim()), 'i');
        filter.$or = [{ name: regex }, { category: regex }, { description: regex }];
      }

      if ((maxPrice !== null && maxPrice !== undefined) || (minPrice !== null && minPrice !== undefined)) {
        filter.price = {};
        if (minPrice !== null && minPrice !== undefined) filter.price.$gte = Number(minPrice);
        if (maxPrice !== null && maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
      }

      const rawProducts = await Product.find(filter)
        .sort({ price: 1 })
        .select(PRODUCT_FIELDS)
        .limit(16)
        .lean();

      const rankedProducts = rankProductsByRelevance(rawProducts, cleanTokens).slice(0, 6);

      if (rankedProducts.length === 0) {
        const label = category || productName || cleanTokens.join(', ') || 'matching products';
        return {
          type: 'direct',
          message: `Sorry, we couldn't find any products matching "${label}".`,
        };
      }

      return {
        type: 'ai_format',
        data: { intent, products: rankedProducts },
        products: rankedProducts,
        syncProductsToReply: true,
      };
    }

    case 'cheapest_product': {
      const filter = {};
      const term = (category || productName || '').trim();
      const cleanTokens = tokenizeKeywords(keywords, term);
      if (cleanTokens.length > 0) {
        const regex = new RegExp(cleanTokens.map(escapeRegex).join('|'), 'i');
        filter.$or = [{ category: regex }, { name: regex }, { description: regex }];
      } else if (term) {
        const regex = new RegExp(escapeRegex(term), 'i');
        filter.$or = [{ category: regex }, { name: regex }, { description: regex }];
      }

      const cheapest = await Product.find(filter)
        .sort({ price: 1 })
        .select(PRODUCT_FIELDS)
        .limit(4)
        .lean();

      if (cheapest.length === 0) {
        return {
          type: 'direct',
          message: `Sorry, we don't have ${term || 'any products'} in our catalog.`,
        };
      }

      return {
        type: 'ai_format',
        data: { intent, products: cheapest },
        products: cheapest,
        syncProductsToReply: true,
      };
    }

    case 'categories': {
      const categories = await Product.distinct('category');
      if (categories.length === 0) {
        return { type: 'direct', message: 'Our catalog is currently empty. Please check back soon!' };
      }
      return { type: 'ai_format', data: { intent, categories: categories.sort() } };
    }

    case 'cart_info': {
      if (!Array.isArray(cartItems) || cartItems.length === 0) {
        return {
          type: 'direct',
          message: 'Your shopping cart is currently empty. Browse the catalog or ask me for recommendations!',
        };
      }
      const totalItems = cartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
      const subtotal = cartItems.reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
        0
      );
      return {
        type: 'ai_format',
        data: {
          intent,
          totalItems,
          subtotal,
          freeShippingThreshold: 500,
          amountNeededForFreeShipping: Math.max(0, 500 - subtotal),
          cartItems,
        },
      };
    }

    case 'account_info': {
      if (!user) {
        return {
          type: 'direct',
          message: 'You are currently browsing as a guest. Please log in to view your account details.',
        };
      }
      return {
        type: 'ai_format',
        data: {
          intent,
          account: {
            name: user.name,
            email: user.email,
            role: user.role,
          },
        },
      };
    }

    case 'cancel_order': {
      if (!user) {
        return { type: 'direct', message: 'Please log in to manage or cancel your orders.' };
      }
      const latestOrder = await Order.findOne({ customer: user._id }).sort({ createdAt: -1 });
      if (!latestOrder) {
        return { type: 'direct', message: 'You do not have any orders to cancel.' };
      }
      if (latestOrder.orderStatus !== 'processing') {
        return {
          type: 'direct',
          message: `Your latest order (#${String(latestOrder._id).slice(-6)}) is already "${latestOrder.orderStatus}" and can no longer be cancelled online.`,
        };
      }
      latestOrder.orderStatus = 'cancelled';
      await latestOrder.save();
      return {
        type: 'direct',
        message: `Your order #${String(latestOrder._id).slice(-6)} (₹${Number(latestOrder.totalAmount || 0).toLocaleString('en-IN')}) has been cancelled.`,
      };
    }

    case 'order_status': {
      if (!user) {
        return {
          type: 'direct',
          message: 'Please log in to view your orders.',
        };
      }

      if (user.role === 'admin') {
        const [totalOrders, deliveredCount, shippedCount, processingCount, recentOrders] =
          await Promise.all([
            Order.countDocuments(),
            Order.countDocuments({ orderStatus: 'delivered' }),
            Order.countDocuments({ orderStatus: 'shipped' }),
            Order.countDocuments({ orderStatus: 'processing' }),
            Order.find()
              .populate('customer', 'name email')
              .sort({ createdAt: -1 })
              .select('items totalAmount paymentStatus orderStatus createdAt customer')
              .limit(5)
              .lean(),
          ]);
        return {
          type: 'ai_format',
          data: {
            intent,
            scope: storeWideOrders ? 'store_wide' : 'admin_overview',
            totalOrders,
            deliveredCount,
            shippedCount,
            processingCount,
            recentOrders,
          },
        };
      }

      const orders = await Order.find({ customer: user._id })
        .sort({ createdAt: -1 })
        .select('items totalAmount paymentStatus orderStatus createdAt')
        .limit(10)
        .lean();

      if (orders.length === 0) {
        return {
          type: 'direct',
          message: 'You have not placed any orders yet.',
        };
      }

      const deliveredCount = orders.filter((o) => o.orderStatus === 'delivered').length;
      return {
        type: 'ai_format',
        data: { intent, scope: 'customer', totalOrders: orders.length, deliveredCount, orders },
      };
    }

    case 'store_policy':
      return { type: 'ai_format', data: { intent, policies: STORE_POLICIES } };

    case 'help':
      return { type: 'ai_format', data: { intent, help: STORE_POLICIES.orderHelp } };

    default:
      return {
        type: 'clarify',
        message:
          "I didn't quite understand that. Try asking me to search products, build a bundle under a budget, compare two items, or manage your cart!",
      };
  }
}

async function generateGroundedResponse(openai, userMessage, dbResult, candidateProducts = []) {
  const stripImages = (arr) =>
    Array.isArray(arr)
      ? arr.map(({ imageUrl, _id, ...rest }) => ({ id: String(_id), ...rest }))
      : arr;

  const sanitizedData = {
    ...dbResult,
    ...(dbResult.products ? { products: stripImages(dbResult.products) } : {}),
  };

  const hasProductCards = Array.isArray(candidateProducts) && candidateProducts.length > 0;

  const completion = await openai.chat.completions.create({
    model: env.openaiModel,
    temperature: 0.25,
    max_tokens: 240,
    messages: [
      {
        role: 'system',
        content: hasProductCards
          ? `You are a helpful e-commerce shopping assistant for NovaCart.
Return ONLY a valid JSON object:
{
  "reply": "Your 2-3 sentence conversational response",
  "selectedIds": ["id1", "id2"]
}
CRITICAL RULES:
1. Answer ONLY using the exact JSON data provided below. NEVER invent products, prices, stock counts, or policies.
2. Put ONLY the exact "id" values of products that genuinely match the customer's request into "selectedIds" (exclude irrelevant items).
3. Your "reply" MUST match the products in "selectedIds"—never mention a product in "reply" that is not in "selectedIds".
4. All prices are in Indian Rupees (₹ / INR).
5. Keep "reply" concise (2-3 sentences). Do NOT include URLs, Markdown images, or long per-item spec lists—interactive product cards rendered below your message already show each item's photo, price, stock, and Add button.`
          : `You are a helpful e-commerce shopping assistant for NovaCart.
CRITICAL RULES:
1. Answer ONLY using the exact JSON data provided below.
2. NEVER invent products, prices, stock counts, or policies not present in the data.
3. All prices are in Indian Rupees (₹ / INR). Always format prices with ₹.
4. Keep your reply concise (2-4 sentences).`,
      },
      {
        role: 'user',
        content: `Customer question: "${userMessage}"\n\nVerified Database / Store Data:\n${JSON.stringify(sanitizedData)}`,
      },
    ],
  });

  const rawContent = completion.choices?.[0]?.message?.content?.trim() || '';

  if (!hasProductCards) {
    return {
      reply: cleanReplyText(rawContent) || FALLBACK_MESSAGE,
      filteredProducts: candidateProducts,
    };
  }

  try {
    const parsed = extractJsonObject(rawContent);
    const reply = cleanReplyText(parsed.reply) || FALLBACK_MESSAGE;
    const selectedIdSet = new Set(
      (Array.isArray(parsed.selectedIds) ? parsed.selectedIds : []).map(String)
    );

    let filteredProducts = candidateProducts.filter((p) => selectedIdSet.has(String(p._id)));

    if (filteredProducts.length === 0) {
      const mentioned = candidateProducts.filter((p) =>
        reply.toLowerCase().includes(String(p.name || '').toLowerCase())
      );
      filteredProducts = mentioned.length > 0 ? mentioned : candidateProducts;
    }

    return { reply, filteredProducts };
  } catch {
    const cleanReply = cleanReplyText(rawContent) || FALLBACK_MESSAGE;
    const mentioned = candidateProducts.filter((p) =>
      cleanReply.toLowerCase().includes(String(p.name || '').toLowerCase())
    );
    return {
      reply: cleanReply,
      filteredProducts: mentioned.length > 0 ? mentioned : candidateProducts,
    };
  }
}

async function recordConversationTurn(user, userMessage, assistantReply) {
  if (!user?._id) return;
  try {
    const newEntries = [
      { role: 'user', content: String(userMessage || '').trim() || '(empty)', createdAt: new Date() },
      { role: 'assistant', content: cleanReplyText(assistantReply).slice(0, 900), createdAt: new Date() },
    ];
    await ChatHistory.findOneAndUpdate(
      { user: user._id },
      {
        $push: {
          messages: {
            $each: newEntries,
            $slice: -60,
          },
        },
      },
      { upsert: true, new: true }
    );
  } catch (err) {
    logger.warn('Failed to persist chat history', err);
  }
}

export async function getUserChatHistory(userId) {
  const doc = await ChatHistory.findOne({ user: userId }).lean();
  return doc?.messages || [];
}

export async function clearUserChatHistory(userId) {
  await ChatHistory.findOneAndUpdate({ user: userId }, { $set: { messages: [] } });
}

export async function handleChatMessage({ message, history = [], user = null, cartItems = [] }) {
  if (isMeaninglessInput(message)) {
    const reply =
      "Could you clarify what you're looking for? Ask me to search products, compare items, build a budget bundle, or add items to your cart.";
    await recordConversationTurn(user, message, reply);
    return {
      reply,
      intent: 'unclear',
    };
  }

  const openai = getOpenAIClient();
  if (!openai) {
    logger.warn('OPENAI_API_KEY is not configured; returning fallback response.');
    await recordConversationTurn(user, message, FALLBACK_MESSAGE);
    return { reply: FALLBACK_MESSAGE, intent: 'fallback', fallback: true };
  }

  try {
    const parsedIntent = await classifyIntent(openai, message.trim(), history);
    const dbOutcome = await queryDatabaseForIntent(
      openai,
      parsedIntent,
      message.trim(),
      user,
      cartItems,
      history
    );

    if (dbOutcome.type === 'direct' || dbOutcome.type === 'clarify') {
      const cleanMsg = cleanReplyText(dbOutcome.message);
      await recordConversationTurn(user, message, cleanMsg);
      return {
        reply: cleanMsg,
        intent: parsedIntent.intent,
        products: dbOutcome.products || [],
        bundle: dbOutcome.bundle || null,
        comparison: dbOutcome.comparison || null,
        action: dbOutcome.action || null,
      };
    }

    const candidateProducts = dbOutcome.products || [];
    const { reply, filteredProducts } = await generateGroundedResponse(
      openai,
      message.trim(),
      dbOutcome.data,
      candidateProducts
    );
    const finalProducts = dbOutcome.syncProductsToReply ? filteredProducts : candidateProducts;

    await recordConversationTurn(user, message, reply);
    return {
      reply,
      intent: parsedIntent.intent,
      products: finalProducts,
      bundle: dbOutcome.bundle || null,
      comparison: dbOutcome.comparison || null,
      action: dbOutcome.action || null,
    };
  } catch (error) {
    logger.error('OpenAI chat service error', {
      message: error.message,
      cause: error.cause?.message || error.cause,
      status: error.status,
    });
    await recordConversationTurn(user, message, FALLBACK_MESSAGE);
    return {
      reply: FALLBACK_MESSAGE,
      intent: 'fallback',
      fallback: true,
    };
  }
}

export async function generateProductCopy({ name, imageUrl = '' }) {
  const openai = getOpenAIClient();
  if (!openai) {
    throw new Error('AI service is not configured.');
  }

  const existingCategories = await Product.distinct('category');
  const completion = await openai.chat.completions.create({
    model: env.openaiModel,
    temperature: 0.4,
    max_tokens: 200,
    messages: [
      {
        role: 'system',
        content: `You write concise, compelling e-commerce product listings.
Return ONLY a valid JSON object:
{
  "description": "2 sentence product description highlighting materials, comfort/utility, and everyday use.",
  "category": "Best matching category from existing list or a clean title-case category",
  "suggestedPrice": number
}
Existing store categories: ${JSON.stringify(existingCategories)}`,
      },
      {
        role: 'user',
        content: `Product Name: "${name}"${imageUrl ? `\nImage URL: ${imageUrl}` : ''}`,
      },
    ],
  });

  const parsed = extractJsonObject(completion.choices?.[0]?.message?.content || '{}');
  return {
    description:
      String(parsed.description || '').trim() ||
      `Crafted for everyday comfort and durability, ${name} blends clean design with reliable quality.`,
    category: String(parsed.category || '').trim() || existingCategories[0] || 'General',
    suggestedPrice: Number(parsed.suggestedPrice) > 0 ? Math.round(Number(parsed.suggestedPrice)) : 999,
  };
}