import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Search,
  ArrowRight,
  Flame,
  ShoppingCart,
  BadgeIndianRupee,
  SearchCheck,
  MessageSquare,
  Scale,
  Check,
  PackagePlus,
  X,
  Camera,
  Tag,
  TrendingUp,
  Clock,
  Star,
} from 'lucide-react';
import apiClient from '../api/axiosClient';
import { useCart } from '../context/CartContext';
import { detectProductKeywords } from '../utils/visualSearch';
import Alert from '../components/common/Alert';

const DEFAULT_QUICK_PROMPTS = [
  'Best headphones under ₹3,000',
  'Desk setup essentials',
  'Travel backpacks & bags',
];

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
const FALLBACK_IMG = 'https://placehold.co/300x200/EDE8FF/28233D?text=NovaCart';

function resolveProductImage(url) {
  if (!url) return FALLBACK_IMG;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [allCatalogProducts, setAllCatalogProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catalogSearch, setCatalogSearch] = useState(() => searchParams.get('search') || '');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [wakingServer, setWakingServer] = useState(false);
  const [error, setError] = useState('');
  const [addedId, setAddedId] = useState(null);

  // Inline Hero AI Assistant State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiScanning, setAiScanning] = useState(false);
  const [aiResponse, setAiResponse] = useState(null);
  const heroFileInputRef = useRef(null);
  const catalogSectionRef = useRef(null);

  const { items: cartItems, addToCart } = useCart();

  // Tailor hero quick-prompts using active cart items if enabled in Navbar Settings
  const quickPrompts = useMemo(() => {
    let aiSuggestionsEnabled = true;
    try {
      const saved = localStorage.getItem('novacart_ui_prefs');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.aiSuggestions === 'boolean') {
          aiSuggestionsEnabled = parsed.aiSuggestions;
        }
      }
    } catch {
      // Ignore storage access errors
    }

    if (aiSuggestionsEnabled && cartItems.length > 0) {
      const leadItem = cartItems[0].name;
      return [
        `Best accessories to pair with ${leadItem}`,
        ...DEFAULT_QUICK_PROMPTS.slice(0, 2),
      ];
    }
    return DEFAULT_QUICK_PROMPTS;
  }, [cartItems]);

  // Sync URL ?search= parameter from Navbar scroll search bar
  useEffect(() => {
    const urlQuery = searchParams.get('search') || '';
    if (urlQuery !== catalogSearch) {
      setCatalogSearch(urlQuery);
      if (urlQuery) {
        catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [searchParams]);

  // Listen for direct navbar search events when already on '/'
  useEffect(() => {
    function handleNavSearchEvent(e) {
      const nextQuery = e.detail?.query ?? '';
      setCatalogSearch(nextQuery);
      if (nextQuery) {
        catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    window.addEventListener('novacart:catalog-search', handleNavSearchEvent);
    return () => window.removeEventListener('novacart:catalog-search', handleNavSearchEvent);
  }, []);

  // Fetch filtered catalog products
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const wakeTimer = setTimeout(() => {
      if (active) setWakingServer(true);
    }, 3000);

    const params = {};
    if (catalogSearch.trim()) params.search = catalogSearch.trim();
    if (category !== 'all') params.category = category;
    if (sort !== 'newest') params.sort = sort;

    apiClient
      .get('/products', { params })
      .then((res) => {
        if (!active) return;
        const fetched = res.data.data.products || [];
        setProducts(fetched);
        setCategories(res.data.data.categories || []);
        if (!catalogSearch.trim() && category === 'all') {
          setAllCatalogProducts(fetched);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load products.');
      })
      .finally(() => {
        clearTimeout(wakeTimer);
        if (active) {
          setLoading(false);
          setWakingServer(false);
        }
      });

    return () => {
      active = false;
      clearTimeout(wakeTimer);
    };
  }, [catalogSearch, category, sort]);

  const sourcePool = allCatalogProducts.length > 0 ? allCatalogProducts : products;

  const featuredPills = useMemo(() => ['all', ...categories.slice(0, 4)], [categories]);

  // Curated Sales & Flash Deals
  const flashDeals = useMemo(() => {
    const inStock = sourcePool.filter((p) => p.stock > 0);
    const discounted = inStock.filter(
      (p) => Number(p.compareAtPrice || p.originalPrice || 0) > Number(p.price)
    );
    const pool = discounted.length >= 3 ? discounted : inStock;

    return pool.slice(0, 4).map((item, idx) => {
      const price = Number(item.price);
      const explicitMrp = Number(item.compareAtPrice || item.originalPrice || 0);
      const mrp =
        explicitMrp > price ? explicitMrp : Math.round((price * (1.2 + idx * 0.05)) / 10) * 10;
      const discountPct = Math.max(10, Math.round(((mrp - price) / mrp) * 100));
      return { ...item, mrp, discountPct };
    });
  }, [sourcePool]);

  // Trending Now Picks
  const trendingPicks = useMemo(() => {
    const dealIds = new Set(flashDeals.map((d) => d._id));
    const inStock = sourcePool.filter((p) => p.stock > 0);
    const nonDeals = inStock.filter((p) => !dealIds.has(p._id));
    const pool = nonDeals.length >= 4 ? nonDeals : inStock;
    return pool.slice(0, 4);
  }, [sourcePool, flashDeals]);

  const budgetPicks = useMemo(
    () => sourcePool.filter((p) => Number(p.price) <= 1200 && p.stock > 0).slice(0, 3),
    [sourcePool]
  );

  const handleAddToCart = (product) => {
    if (!product || product.stock <= 0) return;
    addToCart(product, 1);
    setAddedId(product._id);
    setTimeout(() => setAddedId(null), 1400);
  };

  const jumpToCatalog = (nextCategory = 'all', nextSort = 'newest') => {
    setCategory(nextCategory);
    setSort(nextSort);
    catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  async function askHeroAssistant(promptText, displayQuery = null) {
    const trimmed = (promptText ?? aiPrompt).trim();
    if (!trimmed || aiLoading) return;

    setAiPrompt(displayQuery || trimmed);
    setAiLoading(true);

    try {
      const res = await apiClient.post('/chat', {
        message: trimmed,
        history: aiResponse
          ? [
              { role: 'user', content: aiResponse.query },
              { role: 'assistant', content: aiResponse.reply },
            ]
          : [],
        cartItems: cartItems.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price })),
      });

      const data = res.data?.data || {};
      if (data.action?.type === 'ADD_TO_CART' && data.action.product) {
        addToCart(data.action.product, data.action.quantity || 1);
      }

      setAiResponse({
        query: displayQuery || trimmed,
        reply: data.reply || 'Here is what I found across our catalog.',
        products: data.products || [],
        bundle: data.bundle || null,
        comparison: data.comparison || null,
      });
    } catch (err) {
      setAiResponse({
        query: displayQuery || trimmed,
        reply:
          err.response?.data?.message ||
          'Unable to reach the AI assistant right now. Please try again in a moment.',
        products: [],
        bundle: null,
        comparison: null,
      });
    } finally {
      setAiLoading(false);
    }
  }

  async function handleHeroPhotoSearch(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || aiScanning || aiLoading) return;

    setAiScanning(true);
    try {
      const { topLabel, keywords } = await detectProductKeywords(file);
      const searchTerms = keywords.length > 0 ? keywords.join(' ') : topLabel;
      await askHeroAssistant(
        `Show me products matching: ${searchTerms}`,
        `Visual match: "${topLabel}"`
      );
    } catch {
      setAiResponse({
        query: 'Visual Search',
        reply: 'Could not read that image. Please try another photo.',
        products: [],
        bundle: null,
        comparison: null,
      });
    } finally {
      setAiScanning(false);
    }
  }

  function handleAddHeroBundle(bundle) {
    if (!bundle?.items?.length) return;
    bundle.items.forEach((item) => {
      if (item.stock > 0) addToCart(item, 1);
    });
    setAddedId('bundle');
    setTimeout(() => setAddedId(null), 1600);
  }

  return (
    <div className="container">
      {/* 1. Pastel Editorial Hero Banner with Inline AI Shopping Assistant */}
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '24px',
          border: '1px solid var(--border)',
          background: 'linear-gradient(135deg, var(--secondary) 0%, var(--accent) 100%)',
          padding: '2.5rem 2rem',
          marginBottom: '1.75rem',
          boxShadow: 'var(--shadow)',
        }}
      >
        <div style={{ position: 'relative', zIndex: 2, maxWidth: '820px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '999px',
              padding: '0.35rem 0.85rem',
              fontSize: '0.76rem',
              fontWeight: 700,
              color: 'var(--secondary-text)',
              marginBottom: '1rem',
            }}
          >
            <Sparkles size={14} />
            <span>AI-powered NovaCart shopping</span>
          </div>

          <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.85rem)', lineHeight: 1.15, marginBottom: '0.85rem' }}>
            Find the right product, faster.
          </h1>
          <p style={{ fontSize: '1rem', color: 'var(--text)', opacity: 0.85, maxWidth: '620px', lineHeight: 1.6 }}>
            Tell NovaCart what you need. Your AI shopping assistant compares picks, specs, and prices
            across our curated catalog right here before you buy.
          </p>

          {/* Inline Hero Prompt Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askHeroAssistant(aiPrompt);
            }}
            style={{
              marginTop: '1.5rem',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '16px',
              padding: '0.45rem',
              boxShadow: 'var(--shadow)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                background: 'var(--bg)',
                borderRadius: '12px',
                padding: '0.55rem 0.85rem',
              }}
            >
              <span
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'var(--secondary)',
                  color: 'var(--secondary-text)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Sparkles size={16} />
              </span>
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ask anything — e.g. wireless headphones under ₹3,000 or build a desk setup"
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  width: '100%',
                  fontSize: '0.92rem',
                  color: 'var(--text)',
                }}
              />
              {aiPrompt && (
                <button
                  type="button"
                  onClick={() => setAiPrompt('')}
                  aria-label="Clear prompt"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--muted)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <input
              ref={heroFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleHeroPhotoSearch}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => heroFileInputRef.current?.click()}
              disabled={aiLoading || aiScanning}
              title="Search by photo"
              aria-label="Search by photo"
              style={{ padding: '0.72rem 0.85rem', flexShrink: 0 }}
            >
              <Camera size={17} />
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={aiLoading || aiScanning || !aiPrompt.trim()}
              style={{ padding: '0.72rem 1.2rem', flexShrink: 0 }}
            >
              <span>{aiLoading || aiScanning ? 'Thinking...' : 'Ask NovaCart'}</span>
              <ArrowRight size={15} />
            </button>
          </form>

          {/* Quick-Ask Prompt Chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', marginTop: '1rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text)' }}>Try asking:</span>
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={aiLoading || aiScanning}
                onClick={() => askHeroAssistant(prompt)}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: '999px',
                  padding: '0.35rem 0.85rem',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'var(--text)',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(40,35,61,0.04)',
                }}
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Inline AI Response Card */}
          {(aiLoading || aiScanning || aiResponse) && (
            <div
              style={{
                marginTop: '1.35rem',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '18px',
                padding: '1.25rem',
                boxShadow: '0 10px 28px rgba(40, 35, 61, 0.08)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  paddingBottom: '0.75rem',
                  marginBottom: '0.85rem',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '8px',
                      background: 'var(--secondary)',
                      color: 'var(--secondary-text)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Sparkles size={15} />
                  </span>
                  <strong style={{ fontSize: '0.9rem', color: 'var(--text)' }}>
                    NovaCart AI Assistant
                  </strong>
                  {aiResponse?.comparison?.products?.length > 1 && (
                    <span
                      style={{
                        background: 'var(--tertiary)',
                        color: 'var(--tertiary-text)',
                        borderRadius: '999px',
                        padding: '0.12rem 0.55rem',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                      }}
                    >
                      Side-by-Side Comparison
                    </span>
                  )}
                  {aiResponse?.bundle?.items?.length > 1 && (
                    <span
                      style={{
                        background: 'var(--accent)',
                        color: 'var(--accent-text)',
                        borderRadius: '999px',
                        padding: '0.12rem 0.55rem',
                        fontSize: '0.7rem',
                        fontWeight: 800,
                      }}
                    >
                      Curated Bundle
                    </span>
                  )}
                  {aiResponse?.query && (
                    <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      · “{aiResponse.query}”
                    </span>
                  )}
                </div>

                {!aiLoading && !aiScanning && (
                  <button
                    type="button"
                    onClick={() => setAiResponse(null)}
                    aria-label="Close AI answer"
                    style={{
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      padding: '0.28rem 0.6rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: 'var(--muted)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                    }}
                  >
                    <X size={13} />
                    <span>Dismiss</span>
                  </button>
                )}
              </div>

              {aiLoading || aiScanning ? (
                <p style={{ fontSize: '0.92rem', color: 'var(--muted)', fontWeight: 500 }}>
                  {aiScanning
                    ? 'Analyzing your image to match catalog products...'
                    : 'Searching the curated catalog and comparing options...'}
                </p>
              ) : (
                <>
                  <p style={{ fontSize: '0.94rem', color: 'var(--text)', lineHeight: 1.6 }}>
                    {aiResponse.reply}
                  </p>

                  {(() => {
                    const recommendedList =
                      aiResponse.comparison?.products?.length > 0
                        ? aiResponse.comparison.products
                        : aiResponse.products || [];

                    if (recommendedList.length === 0) return null;

                    return (
                      <div
                        style={{
                          marginTop: '1rem',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                          gap: '0.85rem',
                        }}
                      >
                        {recommendedList.slice(0, 4).map((item) => {
                          const isItemAdded = addedId === item._id;
                          return (
                            <div
                              key={item._id}
                              style={{
                                border: '1px solid var(--border)',
                                borderRadius: '14px',
                                padding: '0.75rem',
                                background: 'var(--bg)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '0.55rem',
                              }}
                            >
                              <Link
                                to={`/products/${item._id}`}
                                style={{ display: 'flex', gap: '0.65rem', alignItems: 'center' }}
                              >
                                <img
                                  src={resolveProductImage(item.imageUrl)}
                                  alt={item.name}
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = FALLBACK_IMG;
                                  }}
                                  style={{
                                    width: '54px',
                                    height: '54px',
                                    borderRadius: '10px',
                                    objectFit: 'cover',
                                    background: 'var(--secondary)',
                                    flexShrink: 0,
                                  }}
                                />
                                <div style={{ minWidth: 0 }}>
                                  <div
                                    style={{
                                      fontWeight: 700,
                                      fontSize: '0.85rem',
                                      color: 'var(--text)',
                                      lineHeight: 1.25,
                                      display: '-webkit-box',
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden',
                                    }}
                                  >
                                    {item.name}
                                  </div>
                                  <div
                                    style={{
                                      fontFamily: 'Manrope, Inter, sans-serif',
                                      fontWeight: 800,
                                      fontSize: '0.9rem',
                                      color: 'var(--text)',
                                      marginTop: '0.2rem',
                                    }}
                                  >
                                    ₹{Number(item.price).toLocaleString('en-IN')}
                                  </div>
                                </div>
                              </Link>

                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ width: '100%' }}
                                disabled={item.stock <= 0}
                                onClick={() => handleAddToCart(item)}
                              >
                                {isItemAdded ? <Check size={14} /> : <ShoppingCart size={14} />}
                                <span>
                                  {item.stock <= 0
                                    ? 'Sold Out'
                                    : isItemAdded
                                      ? 'Added to Cart'
                                      : 'Add to Cart'}
                                </span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {aiResponse.bundle?.items?.length > 1 && (
                    <div
                      style={{
                        marginTop: '0.95rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.65rem',
                        paddingTop: '0.8rem',
                        borderTop: '1px solid var(--border)',
                      }}
                    >
                      {typeof aiResponse.bundle.remainingBudget === 'number' &&
                        aiResponse.bundle.remainingBudget >= 0 && (
                          <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>
                            Fits your budget with ₹
                            {aiResponse.bundle.remainingBudget.toLocaleString('en-IN')} to spare
                          </span>
                        )}

                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleAddHeroBundle(aiResponse.bundle)}
                      >
                        <PackagePlus size={15} />
                        <span>
                          {addedId === 'bundle'
                            ? 'Entire Bundle Added!'
                            : `Add Entire Bundle (₹${Number(
                                aiResponse.bundle.totalPrice
                              ).toLocaleString('en-IN')})`}
                        </span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 2. Season Flash Sales & Limited Deals Section */}
      {!loading && flashDeals.length > 0 && (
        <section
          style={{
            marginBottom: '2rem',
            borderRadius: '24px',
            border: '1px solid var(--border)',
            background: 'linear-gradient(135deg, var(--accent) 0%, var(--surface) 60%, var(--secondary) 100%)',
            padding: '1.75rem',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.85rem',
              marginBottom: '1.35rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    background: 'var(--surface)',
                    color: 'var(--accent-text)',
                    border: '1px solid var(--border)',
                    borderRadius: '999px',
                    padding: '0.24rem 0.72rem',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                  }}
                >
                  <Tag size={13} />
                  <span>SEASON SALE</span>
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: 'var(--text)',
                    background: 'rgba(255,255,255,0.7)',
                    borderRadius: '999px',
                    padding: '0.22rem 0.65rem',
                  }}
                >
                  <Clock size={12} />
                  <span>Ends Tonight · Up to 30% Off</span>
                </span>
              </div>
              <h2 style={{ fontSize: '1.5rem' }}>Flash Deals & Limited Drops</h2>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => jumpToCatalog('all', 'price_asc')}
            >
              <span>Shop all deals</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))',
              gap: '1rem',
            }}
          >
            {flashDeals.map((deal) => {
              const isAdded = addedId === deal._id;
              return (
                <div
                  key={deal._id}
                  className="card"
                  style={{
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.7rem',
                    borderRadius: '18px',
                  }}
                >
                  <Link
                    to={`/products/${deal._id}`}
                    style={{ position: 'relative', display: 'block', borderRadius: '12px', overflow: 'hidden' }}
                  >
                    <img
                      src={resolveProductImage(deal.imageUrl)}
                      alt={deal.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                      style={{
                        width: '100%',
                        height: '155px',
                        objectFit: 'cover',
                        background: 'var(--secondary)',
                        display: 'block',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        top: '0.6rem',
                        left: '0.6rem',
                        background: 'var(--accent)',
                        color: 'var(--accent-text)',
                        border: '1px solid var(--border)',
                        borderRadius: '999px',
                        padding: '0.18rem 0.6rem',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                      }}
                    >
                      -{deal.discountPct}% OFF
                    </span>
                  </Link>

                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)' }}>
                      {deal.category}
                    </span>
                    <Link
                      to={`/products/${deal._id}`}
                      style={{
                        fontWeight: 700,
                        fontSize: '0.95rem',
                        color: 'var(--text)',
                        marginTop: '0.15rem',
                        lineHeight: 1.3,
                      }}
                    >
                      {deal.name}
                    </Link>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: '0.5rem',
                        marginTop: '0.55rem',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'Manrope, Inter, sans-serif',
                          fontWeight: 800,
                          fontSize: '1.08rem',
                          color: 'var(--text)',
                        }}
                      >
                        ₹{Number(deal.price).toLocaleString('en-IN')}
                      </span>
                      <span
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--muted)',
                          textDecoration: 'line-through',
                        }}
                      >
                        ₹{deal.mrp.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ width: '100%', marginTop: '0.8rem' }}
                      onClick={() => handleAddToCart(deal)}
                    >
                      {isAdded ? <Check size={14} /> : <ShoppingCart size={14} />}
                      <span>{isAdded ? 'Added to Cart' : 'Grab Deal'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Trending Now Spotlight Section */}
      {!loading && trendingPicks.length > 0 && (
        <section style={{ marginBottom: '2.25rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '1.15rem',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  color: 'var(--tertiary-text)',
                  background: 'var(--tertiary)',
                  padding: '0.22rem 0.7rem',
                  borderRadius: '999px',
                  marginBottom: '0.35rem',
                }}
              >
                <TrendingUp size={14} />
                <span>Trending This Week</span>
              </div>
              <h2 style={{ fontSize: '1.5rem' }}>Most-loved community picks</h2>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => askHeroAssistant('What are the top trending products right now?')}
            >
              <Sparkles size={14} />
              <span>Ask AI why these trend</span>
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))',
              gap: '1rem',
            }}
          >
            {trendingPicks.map((item, idx) => {
              const isAdded = addedId === item._id;
              return (
                <div
                  key={item._id}
                  className="card"
                  style={{
                    padding: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.9rem',
                    borderRadius: '18px',
                  }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <Link to={`/products/${item._id}`}>
                      <img
                        src={resolveProductImage(item.imageUrl)}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_IMG;
                        }}
                        style={{
                          width: '74px',
                          height: '74px',
                          borderRadius: '14px',
                          objectFit: 'cover',
                          background: 'var(--secondary)',
                        }}
                      />
                    </Link>
                    <span
                      style={{
                        position: 'absolute',
                        top: '-6px',
                        left: '-6px',
                        width: '24px',
                        height: '24px',
                        borderRadius: '999px',
                        background: 'var(--primary)',
                        color: '#FFFFFF',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 3px 8px rgba(40,35,61,0.18)',
                      }}
                    >
                      #{idx + 1}
                    </span>
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        fontSize: '0.72rem',
                        color: 'var(--muted)',
                        fontWeight: 600,
                      }}
                    >
                      <Star size={12} fill="currentColor" color="var(--warning)" />
                      <span>
                        4.{9 - (idx % 3)} · {item.category}
                      </span>
                    </div>

                    <Link
                      to={`/products/${item._id}`}
                      style={{
                        display: 'block',
                        fontWeight: 700,
                        fontSize: '0.92rem',
                        color: 'var(--text)',
                        marginTop: '0.15rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.name}
                    </Link>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        marginTop: '0.45rem',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'Manrope, Inter, sans-serif',
                          fontWeight: 800,
                          fontSize: '0.95rem',
                        }}
                      >
                        ₹{Number(item.price).toLocaleString('en-IN')}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleAddToCart(item)}
                        style={{
                          background: isAdded ? 'var(--tertiary)' : 'var(--secondary)',
                          color: isAdded ? 'var(--tertiary-text)' : 'var(--secondary-text)',
                          border: 'none',
                          borderRadius: '999px',
                          padding: '0.26rem 0.68rem',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                        }}
                      >
                        {isAdded ? <Check size={12} /> : <ShoppingCart size={12} />}
                        <span>{isAdded ? 'Added' : 'Add'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Department, Catalog Filter & Sort Bar */}
      <div
        ref={catalogSectionRef}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: '16px',
          padding: '0.75rem',
          marginBottom: '1.75rem',
          boxShadow: 'var(--shadow)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          {featuredPills.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat === 'all' ? 'All Departments' : cat}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.6rem',
            flex: '1 1 auto',
            justifyContent: 'flex-end',
            alignItems: 'center',
          }}
        >
          <div className="search-wrap" style={{ minWidth: '210px' }}>
            <Search size={15} />
            <input
              className="input"
              style={{ paddingTop: '0.48rem', paddingBottom: '0.48rem', fontSize: '0.84rem' }}
              placeholder="Filter catalog..."
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: '175px', padding: '0.5rem 0.85rem', fontSize: '0.84rem' }}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories ({categories.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', minWidth: '165px', padding: '0.5rem 0.85rem', fontSize: '0.84rem' }}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* 5. Main Catalog Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.25rem',
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--secondary-text)',
              marginBottom: '0.2rem',
            }}
          >
            <Flame size={15} />
            <span>Full Curated Catalog</span>
          </div>
          <h2 style={{ fontSize: '1.55rem' }}>Explore all essentials</h2>
        </div>

        {(category !== 'all' || catalogSearch.trim() !== '') && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setCategory('all');
              setCatalogSearch('');
              setSort('newest');
              if (searchParams.has('search')) setSearchParams({});
            }}
          >
            Reset filters
          </button>
        )}
      </div>

      <Alert message={error} />

      {/* Product Grid */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <p style={{ fontWeight: 600, color: 'var(--text)' }}>
            {wakingServer
              ? 'Waking up the store server (takes ~25s on first visit)...'
              : 'Loading curated catalog...'}
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <p style={{ color: 'var(--muted)' }}>No products match your search criteria.</p>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => {
            const isAdded = addedId === product._id;

            return (
              <div key={product._id} className="product-card">
                <Link to={`/products/${product._id}`} style={{ position: 'relative', display: 'block' }}>
                  <img
                    src={resolveProductImage(product.imageUrl)}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_IMG;
                    }}
                    className="product-img"
                  />
                  <span
                    className="product-category"
                    style={{
                      position: 'absolute',
                      top: '0.75rem',
                      left: '0.75rem',
                      background: 'rgba(255, 255, 255, 0.94)',
                      boxShadow: '0 2px 8px rgba(40,35,61,0.08)',
                    }}
                  >
                    {product.category}
                  </span>
                </Link>

                <div className="product-body">
                  <Link to={`/products/${product._id}`} className="product-title">
                    {product.name}
                  </Link>

                  {product.description && (
                    <p
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--muted)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {product.description}
                    </p>
                  )}

                  {product.stock === 0 ? (
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--danger)' }}>
                      Out of stock
                    </div>
                  ) : product.stock <= 10 ? (
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--warning)' }}>
                      Only {product.stock} left
                    </div>
                  ) : null}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      marginTop: 'auto',
                      paddingTop: '0.65rem',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <div className="product-price" style={{ paddingTop: 0, marginTop: 0 }}>
                      ₹{Number(product.price).toLocaleString('en-IN')}
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={product.stock === 0}
                      onClick={() => handleAddToCart(product)}
                    >
                      {isAdded ? <Check size={15} /> : <ShoppingCart size={15} />}
                      <span>{product.stock === 0 ? 'Sold Out' : isAdded ? 'Added' : 'Add'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 6. Budget Finds Section */}
      {!loading && budgetPicks.length > 0 && (
        <section
          style={{
            marginTop: '3.25rem',
            borderRadius: '24px',
            border: '1px solid var(--border)',
            background: 'var(--surface-hover)',
            padding: '1.75rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '1.25rem',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: 'var(--secondary-text)',
                }}
              >
                <BadgeIndianRupee size={15} />
                <span>Budget finds</span>
              </div>
              <h2 style={{ fontSize: '1.45rem', marginTop: '0.2rem' }}>Top-rated under ₹1,200</h2>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => jumpToCatalog('all', 'price_asc')}
            >
              <span>Sort lowest price</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
              gap: '1rem',
            }}
          >
            {budgetPicks.map((item) => (
              <div
                key={item._id}
                className="card"
                style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem', padding: '1.1rem' }}
              >
                <img
                  src={resolveProductImage(item.imageUrl)}
                  alt={item.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_IMG;
                  }}
                  style={{
                    width: '60px',
                    height: '60px',
                    borderRadius: '12px',
                    objectFit: 'cover',
                    background: 'var(--secondary)',
                    flexShrink: 0,
                  }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <Link
                      to={`/products/${item._id}`}
                      style={{
                        fontWeight: 700,
                        fontSize: '0.92rem',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.name}
                    </Link>
                    <span
                      style={{
                        background: 'var(--tertiary)',
                        color: 'var(--tertiary-text)',
                        borderRadius: '999px',
                        padding: '0.12rem 0.55rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      ₹{Number(item.price).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                    {item.category}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleAddToCart(item)}
                    style={{
                      marginTop: '0.55rem',
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      color: 'var(--secondary-text)',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    + Add to cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7. 3-Column Feature Strip */}
      <section
        className="card"
        style={{
          marginTop: '2.25rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.5rem',
          padding: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.85rem' }}>
          <span
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'var(--secondary)',
              color: 'var(--secondary-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <SearchCheck size={20} />
          </span>
          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Curated catalog</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
              100 verified essentials across 25 categories ready to dispatch.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.85rem' }}>
          <span
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'var(--accent)',
              color: 'var(--accent-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <MessageSquare size={20} />
          </span>
          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Ask in plain language</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
              Describe your budget and priorities naturally in the AI assistant.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.85rem' }}>
          <span
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'var(--tertiary)',
              color: 'var(--tertiary-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Scale size={20} />
          </span>
          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Compare with confidence</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
              Compare options side by side and add items directly to your cart.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}