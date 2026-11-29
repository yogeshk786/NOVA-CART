import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const FREE_SHIPPING_THRESHOLD = 500;
const SHIPPING_FEE = 49;
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
const FALLBACK_IMG = 'https://placehold.co/240x240/EDE8FF/28233D?text=NovaCart';

function resolveImage(url) {
  if (!url) return FALLBACK_IMG;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, subtotal, totalItems, updateQuantity, removeFromCart, clearCart } = useCart();
  const navigate = useNavigate();

  const numericSubtotal = Number(subtotal) || 0;
  const qualifiesFreeShipping = numericSubtotal >= FREE_SHIPPING_THRESHOLD;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - numericSubtotal);
  const shippingProgress = Math.min(100, (numericSubtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const shippingCost = items.length === 0 || qualifiesFreeShipping ? 0 : SHIPPING_FEE;
  const orderTotal = numericSubtotal + shippingCost;

  if (items.length === 0) {
    return (
      <div className="container">
        <div
          className="card"
          style={{
            maxWidth: '540px',
            margin: '2.5rem auto',
            padding: '2.75rem 2rem',
            textAlign: 'center',
            borderRadius: '24px',
          }}
        >
          <span
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: 'var(--secondary)',
              color: 'var(--secondary-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            <ShoppingBag size={26} />
          </span>

          <h1 style={{ fontSize: '1.6rem', marginBottom: '0.45rem' }}>Your cart is empty</h1>
          <p style={{ fontSize: '0.92rem', color: 'var(--muted)', marginBottom: '1.5rem' }}>
            Explore our curated catalog or ask the NovaCart AI assistant to build a custom bundle
            for you.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/" className="btn btn-primary">
              <Sparkles size={16} />
              <span>Explore Catalog</span>
            </Link>
            {user && (
              <Link to="/orders" className="btn btn-secondary">
                <span>View Past Orders</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: 'var(--secondary-text)',
              marginBottom: '0.35rem',
            }}
          >
            <ArrowLeft size={15} />
            <span>Continue shopping</span>
          </Link>
          <h1 style={{ fontSize: '1.85rem' }}>
            Shopping Cart{' '}
            <span
              style={{
                fontSize: '1rem',
                fontWeight: 700,
                color: 'var(--muted)',
              }}
            >
              ({totalItems} {totalItems === 1 ? 'item' : 'items'})
            </span>
          </h1>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={clearCart}
          style={{ color: 'var(--danger)' }}
        >
          <Trash2 size={14} />
          <span>Clear Cart</span>
        </button>
      </div>

      {/* Free Shipping Progress Banner */}
      <div
        className="card"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          background: qualifiesFreeShipping
            ? 'linear-gradient(135deg, var(--tertiary) 0%, var(--surface) 100%)'
            : 'linear-gradient(135deg, var(--secondary) 0%, var(--surface) 100%)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '0.55rem',
            fontSize: '0.88rem',
            fontWeight: 700,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Truck
              size={17}
              color={qualifiesFreeShipping ? 'var(--tertiary-text)' : 'var(--secondary-text)'}
            />
            <span>
              {qualifiesFreeShipping
                ? 'You unlocked FREE express delivery on this order!'
                : `Add ₹${remainingForFreeShipping.toLocaleString('en-IN')} more to unlock FREE express delivery.`}
            </span>
          </div>
          <span
            style={{
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: '0.78rem',
              color: 'var(--muted)',
            }}
          >
            {Math.round(shippingProgress)}%
          </span>
        </div>

        <div
          style={{
            height: '7px',
            borderRadius: '999px',
            background: 'rgba(40, 35, 61, 0.08)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${shippingProgress}%`,
              height: '100%',
              borderRadius: '999px',
              background: qualifiesFreeShipping ? 'var(--tertiary-text)' : 'var(--primary)',
              transition: 'width 0.25s ease',
            }}
          />
        </div>
      </div>

      {/* Main 2-Column Layout: Items List + Order Summary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        {/* Left: Cart Items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', gridColumn: 'span 2' }}>
          {items.map((item) => {
            const productId = item._id || item.productId;
            const maxStock = typeof item.stock === 'number' ? item.stock : 99;
            const lineTotal = Number(item.price) * Number(item.quantity);

            return (
              <div
                key={productId}
                className="card"
                style={{
                  padding: '1.1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 240px' }}>
                  <Link to={`/products/${productId}`}>
                    <img
                      src={resolveImage(item.imageUrl)}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMG;
                      }}
                      style={{
                        width: '76px',
                        height: '76px',
                        borderRadius: '14px',
                        objectFit: 'cover',
                        background: 'var(--secondary)',
                        flexShrink: 0,
                      }}
                    />
                  </Link>

                  <div style={{ minWidth: 0 }}>
                    {item.category && (
                      <span
                        style={{
                          display: 'inline-block',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          background: 'var(--secondary)',
                          color: 'var(--secondary-text)',
                          padding: '0.14rem 0.55rem',
                          borderRadius: '999px',
                          marginBottom: '0.3rem',
                        }}
                      >
                        {item.category}
                      </span>
                    )}
                    <Link
                      to={`/products/${productId}`}
                      style={{
                        display: 'block',
                        fontWeight: 700,
                        fontSize: '0.98rem',
                        color: 'var(--text)',
                        marginBottom: '0.2rem',
                      }}
                    >
                      {item.name}
                    </Link>
                    <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                      ₹{Number(item.price).toLocaleString('en-IN')} each
                    </div>
                  </div>
                </div>

                {/* Quantity Stepper & Line Total */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      background: 'var(--bg)',
                      padding: '0.2rem',
                    }}
                  >
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => updateQuantity(productId, item.quantity - 1)}
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Minus size={14} />
                    </button>

                    <span
                      style={{
                        minWidth: '30px',
                        textAlign: 'center',
                        fontWeight: 700,
                        fontSize: '0.9rem',
                      }}
                    >
                      {item.quantity}
                    </span>

                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={item.quantity >= maxStock}
                      onClick={() => updateQuantity(productId, item.quantity + 1)}
                      style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'transparent',
                        color: item.quantity >= maxStock ? 'var(--muted)' : 'var(--text)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: item.quantity >= maxStock ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div
                    style={{
                      fontFamily: 'Manrope, Inter, sans-serif',
                      fontWeight: 800,
                      fontSize: '1rem',
                      minWidth: '84px',
                      textAlign: 'right',
                    }}
                  >
                    ₹{lineTotal.toLocaleString('en-IN')}
                  </div>

                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeFromCart(productId)}
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--danger)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Sticky Order Summary */}
        <aside
          className="card"
          style={{
            padding: '1.5rem',
            position: 'sticky',
            top: '6.5rem',
            borderRadius: '20px',
          }}
        >
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Order Summary</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
              <span>Subtotal ({totalItems} items)</span>
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>
                ₹{numericSubtotal.toLocaleString('en-IN')}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
              <span>Delivery</span>
              <span
                style={{
                  color: qualifiesFreeShipping ? 'var(--tertiary-text)' : 'var(--text)',
                  fontWeight: 700,
                }}
              >
                {qualifiesFreeShipping ? 'FREE' : `₹${SHIPPING_FEE}`}
              </span>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: '0.85rem',
                marginTop: '0.35rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '1rem' }}>Total</span>
              <span
                style={{
                  fontFamily: 'Manrope, Inter, sans-serif',
                  fontWeight: 800,
                  fontSize: '1.35rem',
                }}
              >
                ₹{orderTotal.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {authLoading ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled
              style={{ width: '100%', marginTop: '1.25rem', padding: '0.78rem 1rem' }}
            >
              Checking session...
            </button>
          ) : user ? (
            <div style={{ marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('/checkout')}
                style={{ width: '100%', padding: '0.78rem 1rem' }}
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={16} />
              </button>
              <p
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--muted)',
                  marginTop: '0.65rem',
                  textAlign: 'center',
                }}
              >
                Signed in as <strong style={{ color: 'var(--text)' }}>{user.name}</strong>
              </p>
            </div>
          ) : (
            <div
              style={{
                marginTop: '1.25rem',
                padding: '0.9rem',
                borderRadius: '14px',
                background: 'var(--bg)',
                border: '1px solid var(--border)',
              }}
            >
              <p style={{ fontSize: '0.84rem', color: 'var(--text)', fontWeight: 600, marginBottom: '0.65rem' }}>
                Sign in to place your order and track delivery.
              </p>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link
                  to="/login"
                  state={{ from: '/checkout' }}
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                >
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                  Create Account
                </Link>
              </div>
            </div>
          )}

          <div
            style={{
              marginTop: '1rem',
              paddingTop: '0.85rem',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.78rem',
              color: 'var(--muted)',
            }}
          >
            <ShieldCheck size={15} color="var(--tertiary-text)" />
            <span>Instant stock reservation & verified dispatch</span>
          </div>
        </aside>
      </div>
    </div>
  );
}