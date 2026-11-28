import { useEffect, useRef, useState } from 'react';
import { Camera, MessageCircle, PackagePlus, Send, ShoppingCart, Sparkles, Trash2, X } from 'lucide-react';
import apiClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { detectProductKeywords } from '../../utils/visualSearch';

const INITIAL_MESSAGE = {
  role: 'assistant',
  content:
    'Hi! I am your NovaCart AI Shopping Agent. Ask me to find products, compare items, build a budget bundle, add items to your cart, or upload a photo to shop visually!',
};

const FREE_SHIPPING_LIMIT = 500;
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
const FALLBACK_IMG = 'https://placehold.co/300x200/1a1a1a/d4af37?text=NovaCart';

function resolveProductImage(url) {
  if (!url) return FALLBACK_IMG;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function FloatingChatWidget() {
  const { user, isAdmin } = useAuth();
  const { items: cartItems, addToCart, subtotal } = useCart();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [scanningImage, setScanningImage] = useState(false);
  const [addedIds, setAddedIds] = useState({});
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);

  const userId = user?._id || user?.id;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_LIMIT - subtotal);

  useEffect(() => {
    setInput('');
    if (!userId) {
      setMessages([INITIAL_MESSAGE]);
      return;
    }

    let active = true;
    apiClient
      .get('/chat/history')
      .then((res) => {
        if (!active) return;
        const saved = res.data?.data?.messages || [];
        setMessages(saved.length > 0 ? saved : [INITIAL_MESSAGE]);
      })
      .catch(() => {
        if (active) setMessages([INITIAL_MESSAGE]);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, scanningImage, open]);

  function handleQuickAdd(product, qty = 1) {
    if (!product || product.stock <= 0) return;
    addToCart(product, qty);
    setAddedIds((prev) => ({ ...prev, [product._id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product._id]: false }));
    }, 1800);
  }

  function handleAddBundle(bundle) {
    if (!bundle?.items?.length) return;
    bundle.items.forEach((item) => {
      if (item.stock > 0) addToCart(item, 1);
    });
    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        content: `Added all ${bundle.items.length} bundle items (₹${Number(bundle.totalPrice).toLocaleString('en-IN')}) to your cart!`,
      },
    ]);
  }

  async function handleClearHistory() {
    if (!userId) {
      setMessages([INITIAL_MESSAGE]);
      return;
    }
    try {
      await apiClient.delete('/chat/history');
      setMessages([INITIAL_MESSAGE]);
    } catch {
      // Keep existing UI state if delete fails
    }
  }

  async function sendPrompt(textToSend, displayLabel = null) {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg = { role: 'user', content: displayLabel || trimmed };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await apiClient.post('/chat', {
        message: trimmed,
        history: nextMessages.slice(-8).map((m) => ({
          role: m.role,
          content: String(m.content || '').slice(0, 900),
        })),
        cartItems: cartItems.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price })),
      });

      const data = res.data?.data || {};
      const reply = data.reply || 'Sorry, I could not generate a response.';

      // Execute agentic ADD_TO_CART action automatically
      if (data.action?.type === 'ADD_TO_CART' && data.action.product) {
        addToCart(data.action.product, data.action.quantity || 1);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: reply,
          products: data.products || [],
          bundle: data.bundle || null,
          comparison: data.comparison || null,
        },
      ]);
    } catch (error) {
      const errMsg =
        error.response?.data?.message ||
        'Unable to reach the assistant right now. Please try again in a moment.';
      setMessages((prev) => [...prev, { role: 'assistant', content: errMsg }]);
    } finally {
      setLoading(false);
    }
  }

  function handleSend(e) {
    e.preventDefault();
    sendPrompt(input);
  }

  async function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || scanningImage || loading) return;

    setScanningImage(true);
    try {
      const { topLabel, keywords } = await detectProductKeywords(file);
      const searchTerms = keywords.length > 0 ? keywords.join(' ') : topLabel;
      await sendPrompt(
        `Show me products matching: ${searchTerms}`,
        `📷 Visual Search: "${topLabel}"`
      );
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Could not read that image. Please try another photo.' },
      ]);
    } finally {
      setScanningImage(false);
    }
  }

  const quickPrompts = isAdmin
    ? [
        'Show low stock items under 15',
        'Store order summary',
        'Build a tech bundle under ₹5000',
      ]
    : [
        ...(subtotal > 0 && remainingForFreeShipping > 0
          ? [`Products under ₹${Math.ceil(remainingForFreeShipping)}`]
          : ['Build a setup under ₹4000']),
        'Cheapest electronics',
        'Compare top headphones',
      ];

  return (
    <>
      {open && (
        <div
          className="chat-window"
          role="dialog"
          aria-label="Store Assistant Chat"
          style={{ width: '380px', maxWidth: 'calc(100vw - 24px)', height: '540px', maxHeight: '82vh' }}
        >
          <div className="chat-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Sparkles size={16} color="#d4af37" />
              <span>AI Shopping Agent</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={handleClearHistory}
                title="Clear chat history"
                style={{ background: 'transparent', border: 'none', color: '#b6ab93', cursor: 'pointer' }}
                aria-label="Clear chat history"
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#f3e5c0', cursor: 'pointer' }}
                aria-label="Close chat"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Proactive Free-Shipping Nudge Bar */}
          {subtotal > 0 && (
            <div
              style={{
                padding: '0.45rem 0.75rem',
                background: remainingForFreeShipping === 0 ? 'rgba(34,197,94,0.14)' : 'rgba(212,175,55,0.12)',
                borderBottom: '1px solid rgba(212,175,55,0.2)',
                fontSize: '0.76rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>
                {remainingForFreeShipping === 0
                  ? '🎉 You unlocked FREE shipping!'
                  : `Add ₹${remainingForFreeShipping.toFixed(0)} more for FREE shipping`}
              </span>
              {remainingForFreeShipping > 0 && (
                <button
                  type="button"
                  onClick={() => sendPrompt(`Show products under ₹${Math.ceil(remainingForFreeShipping)}`)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#d4af37',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                    textDecoration: 'underline',
                  }}
                >
                  Find picks
                </button>
              )}
            </div>
          )}

          <div className="chat-messages">
            {messages.map((msg, idx) => (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                <div className={`chat-bubble ${msg.role}`}>{msg.content}</div>

                {/* Side-by-Side Comparison View */}
                {msg.role === 'assistant' && msg.comparison?.products?.length >= 2 && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${Math.min(msg.comparison.products.length, 2)}, 1fr)`,
                      gap: '0.5rem',
                      marginTop: '0.15rem',
                    }}
                  >
                    {msg.comparison.products.slice(0, 2).map((p) => (
                      <div
                        key={p._id}
                        style={{
                          border: '1px solid rgba(212,175,55,0.35)',
                          borderRadius: '10px',
                          padding: '0.55rem',
                          background: 'rgba(255,255,255,0.03)',
                          fontSize: '0.78rem',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '0.35rem',
                        }}
                      >
                        <div>
                          <img
                            src={resolveProductImage(p.imageUrl)}
                            alt={p.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = FALLBACK_IMG;
                            }}
                            style={{
                              width: '100%',
                              height: '72px',
                              objectFit: 'cover',
                              borderRadius: '6px',
                              marginBottom: '0.35rem',
                            }}
                          />
                          <div style={{ fontWeight: 700, lineHeight: 1.25 }}>{p.name}</div>
                          <div style={{ color: '#d4af37', fontWeight: 700, margin: '0.2rem 0' }}>
                            ₹{Number(p.price).toLocaleString('en-IN')}
                          </div>
                          <div style={{ fontSize: '0.72rem', opacity: 0.8 }}>{p.category}</div>
                          <div style={{ fontSize: '0.72rem', color: p.stock > 0 ? '#4ade80' : '#f87171' }}>
                            {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ width: '100%', fontSize: '0.72rem', padding: '0.3rem' }}
                          disabled={p.stock <= 0}
                          onClick={() => handleQuickAdd(p)}
                        >
                          {addedIds[p._id] ? 'Added ✓' : 'Add to Cart'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Interactive Product Cards (Horizontal Scroll) */}
                {msg.role === 'assistant' &&
                  !msg.comparison &&
                  Array.isArray(msg.products) &&
                  msg.products.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        gap: '0.55rem',
                        overflowX: 'auto',
                        paddingBottom: '0.3rem',
                      }}
                    >
                      {msg.products.map((p) => (
                        <div
                          key={p._id}
                          style={{
                            minWidth: '155px',
                            maxWidth: '155px',
                            border: '1px solid rgba(255,255,255,0.12)',
                            borderRadius: '10px',
                            padding: '0.5rem',
                            background: 'rgba(255,255,255,0.04)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '0.35rem',
                            fontSize: '0.78rem',
                          }}
                        >
                          <div>
                            <img
                              src={resolveProductImage(p.imageUrl)}
                              alt={p.name}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = FALLBACK_IMG;
                              }}
                              style={{
                                width: '100%',
                                height: '78px',
                                objectFit: 'cover',
                                borderRadius: '6px',
                                marginBottom: '0.35rem',
                              }}
                            />
                            <div
                              style={{
                                fontWeight: 600,
                                lineHeight: 1.25,
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {p.name}
                            </div>
                            <div style={{ color: '#d4af37', fontWeight: 700, marginTop: '0.2rem' }}>
                              ₹{Number(p.price).toLocaleString('en-IN')}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: p.stock > 0 ? '#4ade80' : '#f87171' }}>
                              {p.stock > 0 ? `${p.stock} left` : 'Out of stock'}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{
                              width: '100%',
                              fontSize: '0.73rem',
                              padding: '0.32rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '0.25rem',
                            }}
                            disabled={p.stock <= 0}
                            onClick={() => handleQuickAdd(p)}
                          >
                            <ShoppingCart size={12} />
                            {p.stock <= 0 ? 'Sold Out' : addedIds[p._id] ? 'Added ✓' : 'Add'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                {/* Bundle Total & 1-Click Add Entire Bundle CTA */}
                {msg.role === 'assistant' && msg.bundle?.items?.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{
                      alignSelf: 'flex-start',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontSize: '0.78rem',
                    }}
                    onClick={() => handleAddBundle(msg.bundle)}
                  >
                    <PackagePlus size={14} />
                    Add Entire Bundle (₹{Number(msg.bundle.totalPrice).toLocaleString('en-IN')})
                  </button>
                )}
              </div>
            ))}

            {(loading || scanningImage) && (
              <div className="chat-bubble assistant">
                {scanningImage ? 'Analyzing photo locally...' : 'Thinking...'}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Action Prompt Chips */}
          <div
            style={{
              display: 'flex',
              gap: '0.35rem',
              overflowX: 'auto',
              padding: '0.35rem 0.65rem',
              borderTop: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {quickPrompts.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendPrompt(chip)}
                disabled={loading || scanningImage}
                style={{
                  whiteSpace: 'nowrap',
                  fontSize: '0.72rem',
                  padding: '0.22rem 0.55rem',
                  borderRadius: '999px',
                  border: '1px solid rgba(212,175,55,0.35)',
                  background: 'rgba(212,175,55,0.08)',
                  color: 'inherit',
                  cursor: 'pointer',
                }}
              >
                {chip}
              </button>
            ))}
          </div>

          <form className="chat-input-row" onSubmit={handleSend}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelected}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading || scanningImage}
              title="Search by photo (runs locally in browser)"
              aria-label="Visual search with photo"
            >
              <Camera size={16} />
            </button>
            <input
              className="input"
              placeholder="Ask, compare, build bundle..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading || scanningImage}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={loading || scanningImage || !input.trim()}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="chat-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle AI Store Assistant"
      >
        {open ? <X size={18} /> : <MessageCircle size={18} color="#d4af37" />}
        <span>AI Assistant</span>
      </button>
    </>
  );
}