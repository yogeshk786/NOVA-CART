import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ShoppingCart,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  Sparkles,
} from 'lucide-react';
import apiClient from '../api/axiosClient';
import { useCart } from '../context/CartContext';
import Alert from '../components/common/Alert';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);
  const { addToCart } = useCart();

  useEffect(() => {
    setLoading(true);
    setQuantity(1);
    apiClient
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data.data.product))
      .catch((err) => setError(err.response?.data?.message || 'Product not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  function handleAdd() {
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  const formatINR = (amount) =>
    Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  if (loading) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <p style={{ fontWeight: 600, color: 'var(--text)' }}>Loading product details...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container">
        <Alert message={error || 'Product not found.'} />
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={16} />
          <span>Back to Catalog</span>
        </Link>
      </div>
    );
  }

  const inStock = product.stock > 0;

  return (
    <div className="container">
      <Link
        to="/"
        className="nav-link"
        style={{
          marginBottom: '1.25rem',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.45rem',
          fontWeight: 600,
        }}
      >
        <ArrowLeft size={16} />
        <span>Back to Catalog</span>
      </Link>

      <div className="card detail-grid" style={{ padding: '1.75rem', alignItems: 'center' }}>
        {/* Product Image Container */}
        <div
          style={{
            background: 'var(--secondary)',
            borderRadius: '18px',
            border: '1px solid var(--border)',
            overflow: 'hidden',
            aspectRatio: '1 / 1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={product.imageUrl}
            alt={product.name}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
            }}
          />
        </div>

        {/* Product Info & Purchase Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="product-category">{product.category}</span>
            <span className={`status-pill ${inStock ? 'pill-green' : 'pill-red'}`}>
              {inStock
                ? product.stock <= 10
                  ? `Only ${product.stock} left`
                  : 'In Stock'
                : 'Out of Stock'}
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.15rem)', lineHeight: 1.2 }}>
            {product.name}
          </h1>

          <div
            style={{
              fontFamily: 'Manrope, Inter, sans-serif',
              fontSize: '1.85rem',
              fontWeight: 800,
              color: 'var(--text)',
            }}
          >
            ₹{formatINR(product.price)}
          </div>

          <p
            style={{
              color: 'var(--muted)',
              fontSize: '0.96rem',
              lineHeight: 1.65,
              paddingBottom: '0.5rem',
              borderBottom: '1px solid var(--border)',
            }}
          >
            {product.description || 'Curated NovaCart essential crafted for everyday reliability.'}
          </p>

          {inStock && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.85rem',
                alignItems: 'center',
                marginTop: '0.25rem',
              }}
            >
              {/* Quantity Stepper */}
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  padding: '0.25rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: quantity <= 1 ? 'not-allowed' : 'pointer',
                    opacity: quantity <= 1 ? 0.4 : 1,
                  }}
                >
                  <Minus size={15} />
                </button>

                <span
                  style={{
                    minWidth: '38px',
                    textAlign: 'center',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                  }}
                >
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  disabled={quantity >= product.stock}
                  aria-label="Increase quantity"
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '8px',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: quantity >= product.stock ? 'not-allowed' : 'pointer',
                    opacity: quantity >= product.stock ? 0.4 : 1,
                  }}
                >
                  <Plus size={15} />
                </button>
              </div>

              {/* Add to Cart CTA */}
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAdd}
                style={{ flex: '1 1 200px', padding: '0.78rem 1.25rem', fontSize: '0.95rem' }}
              >
                {added ? <Check size={18} /> : <ShoppingCart size={18} />}
                <span>{added ? 'Added to Cart!' : 'Add to Cart'}</span>
              </button>

              {/* Ask AI About This Product */}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent('novacart:open-chat', {
                      detail: { prompt: `Tell me more about ${product.name} and similar options` },
                    })
                  )
                }
                style={{ padding: '0.78rem 1rem' }}
              >
                <Sparkles size={16} />
                <span>Ask AI</span>
              </button>
            </div>
          )}

          {/* Product Guarantees */}
          <div
            style={{
              marginTop: '0.75rem',
              padding: '0.9rem 1rem',
              borderRadius: '14px',
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem',
              fontSize: '0.82rem',
              color: 'var(--muted)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Truck size={16} style={{ color: 'var(--secondary-text)', flexShrink: 0 }} />
              <span>Free standard delivery</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={16} style={{ color: 'var(--tertiary-text)', flexShrink: 0 }} />
              <span>Verified quality guarantee</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}