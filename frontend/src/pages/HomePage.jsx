import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import apiClient from '../api/axiosClient';
import { useCart } from '../context/CartContext';
import Alert from '../components/common/Alert';

const QUICK_PROMPTS = [
  'Best headphones under ₹3,000',
  'Desk setup essentials',
  'Travel backpacks & bags',
];

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [wakingServer, setWakingServer] = useState(false);
  const [error, setError] = useState('');
  const [addedId, setAddedId] = useState(null);
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const wakeTimer = setTimeout(() => {
      if (active) setWakingServer(true);
    }, 3000);

    const params = {};
    if (search.trim()) params.search = search.trim();
    if (category !== 'all') params.category = category;
    if (sort !== 'newest') params.sort = sort;

    apiClient
      .get('/products', { params })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.data.products || []);
        setCategories(res.data.data.categories || []);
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
  }, [search, category, sort]);

  const featuredPills = useMemo(() => ['all', ...categories.slice(0, 4)], [categories]);

  const budgetPicks = useMemo(
    () => products.filter((p) => Number(p.price) <= 1200 && p.stock > 0).slice(0, 3),
    [products]
  );

  const handleOpenChatWithPrompt = (promptText) => {
    const query = (promptText ?? search).trim();
    if (query) setSearch(query);
    window.dispatchEvent(new CustomEvent('novacart:open-chat', { detail: { prompt: query } }));
  };

  const handleAddToCart = (product) => {
    addToCart(product, 1);
    setAddedId(product._id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="container">
      {/* Pastel Editorial Hero Banner */}
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '24px',
          border: '1px solid var(--border)',
          background: 'linear-gradient(135deg, var(--secondary) 0%, var(--accent) 100%)',
          padding: '2.5rem 2rem',
          marginBottom: '1.5rem',
          boxShadow: 'var(--shadow)',
        }}
      >
        <div style={{ position: 'relative', zIndex: 2, maxWidth: '720px' }}>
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
          <p style={{ fontSize: '1rem', color: 'var(--text)', opacity: 0.85, maxWidth: '600px', lineHeight: 1.6 }}>
            Tell NovaCart what you need. Your AI shopping assistant compares picks, specs, and prices
            across our curated catalog before you buy.
          </p>

          {/* Hero Search + Ask AI Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleOpenChatWithPrompt(search);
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
                <Search size={16} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ask anything or search — e.g. wireless headphones under ₹3,000"
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  width: '100%',
                  fontSize: '0.92rem',
                  color: 'var(--text)',
                }}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ padding: '0.72rem 1.15rem', flexShrink: 0 }}>
              <span>Ask NovaCart</span>
              <ArrowRight size={15} />
            </button>
          </form>

          {/* Quick-Ask Prompt Chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', marginTop: '1rem' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text)' }}>Try asking:</span>
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleOpenChatWithPrompt(prompt)}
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
        </div>
      </section>

      {/* Clean Single-Row Department & Sort Bar */}
      <div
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

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', flex: '1 1 auto', justifyContent: 'flex-end' }}>
          <select
            className="select"
            style={{ width: 'auto', minWidth: '185px', padding: '0.5rem 0.85rem', fontSize: '0.84rem' }}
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
            style={{ width: 'auto', minWidth: '175px', padding: '0.5rem 0.85rem', fontSize: '0.84rem' }}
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

      {/* Section Header */}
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
            <span>Trending on NovaCart</span>
          </div>
          <h2 style={{ fontSize: '1.55rem' }}>Popular picks people are buying now</h2>
        </div>

        {(category !== 'all' || search.trim() !== '') && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setCategory('all');
              setSearch('');
              setSort('newest');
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
                  <img src={product.imageUrl} alt={product.name} className="product-img" />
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

      {/* Budget Finds Section */}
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
              onClick={() => setSort('price_asc')}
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
                  src={item.imageUrl}
                  alt={item.name}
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

      {/* 3-Column Feature Strip */}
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