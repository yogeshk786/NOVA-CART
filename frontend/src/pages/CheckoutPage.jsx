import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  CreditCard,
  ShoppingBag,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import apiClient from '../api/axiosClient';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/common/Alert';

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const [address, setAddress] = useState({
    fullName: user?.name || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    phone: '',
  });
  const [paymentToken, setPaymentToken] = useState('test_card_success');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const formatINR = (amount) =>
    Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  if (confirmedOrder) {
    return (
      <div className="container">
        <div className="card" style={{ maxWidth: '580px', margin: '1.5rem auto', padding: '2.25rem' }}>
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '14px',
              background: 'var(--tertiary)',
              color: 'var(--tertiary-text)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.1rem',
            }}
          >
            <CheckCircle2 size={28} />
          </div>

          <span className="status-pill pill-green" style={{ marginBottom: '0.65rem' }}>
            Order Confirmed
          </span>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.4rem' }}>
            Thank you for your order!
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
            We have received your order and started preparing it for dispatch.
          </p>

          <div
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: '14px',
              padding: '1.1rem 1.25rem',
              marginBottom: '1.5rem',
              display: 'grid',
              gap: '0.6rem',
              fontSize: '0.9rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted)' }}>Order Reference</span>
              <strong style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                #{confirmedOrder._id.slice(-8).toUpperCase()}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--muted)' }}>Payment Status</span>
              <strong style={{ textTransform: 'capitalize' }}>{confirmedOrder.paymentStatus}</strong>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: '0.6rem',
                borderTop: '1px solid var(--border)',
                fontSize: '1rem',
              }}
            >
              <span>Total Paid</span>
              <strong>₹{formatINR(confirmedOrder.totalAmount)}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/orders" className="btn btn-primary" style={{ flex: 1 }}>
              View Order History
            </Link>
            <Link to="/" className="btn btn-secondary" style={{ flex: 1 }}>
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container">
        <div
          className="card"
          style={{
            maxWidth: '480px',
            margin: '2rem auto',
            textAlign: 'center',
            padding: '2.5rem 1.75rem',
          }}
        >
          <div
            style={{
              width: '50px',
              height: '50px',
              borderRadius: '14px',
              background: 'var(--secondary)',
              color: 'var(--secondary-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            <ShoppingBag size={24} />
          </div>
          <h2 style={{ fontSize: '1.35rem', marginBottom: '0.4rem' }}>Your cart is empty</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            Add items from the catalog or ask our AI assistant for recommendations before checking out.
          </p>
          <Link to="/" className="btn btn-primary">
            Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiClient.post('/orders', {
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        shippingAddress: address,
        paymentToken,
      });
      setConfirmedOrder(res.data.data.order);
      clearCart();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order.');
    } finally {
      setSubmitting(false);
    }
  }

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="container">
      <div style={{ marginBottom: '1.5rem' }}>
        <Link
          to="/cart"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: 'var(--muted)',
            marginBottom: '0.6rem',
          }}
        >
          <ArrowLeft size={15} />
          <span>Back to Cart</span>
        </Link>
        <h1 style={{ fontSize: '1.9rem' }}>Checkout</h1>
        <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: '0.2rem' }}>
          Complete your delivery details and confirm your order.
        </p>
      </div>

      <Alert message={error} />

      <div className="detail-grid" style={{ alignItems: 'start' }}>
        <form className="card" onSubmit={handleSubmit} style={{ padding: '1.75rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem',
              marginBottom: '1.25rem',
            }}
          >
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                background: 'var(--secondary)',
                color: 'var(--secondary-text)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MapPin size={17} />
            </span>
            <h2 style={{ fontSize: '1.2rem' }}>Shipping Address</h2>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="checkout-name">
              Full Name
            </label>
            <input
              id="checkout-name"
              className="input"
              placeholder="Recipient full name"
              required
              value={address.fullName}
              onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="checkout-street">
              Street Address
            </label>
            <input
              id="checkout-street"
              className="input"
              placeholder="House/Flat no., Building, Street"
              required
              value={address.street}
              onChange={(e) => setAddress({ ...address, street: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="checkout-city">
                City
              </label>
              <input
                id="checkout-city"
                className="input"
                placeholder="e.g. Mumbai"
                required
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="checkout-state">
                State
              </label>
              <input
                id="checkout-state"
                className="input"
                placeholder="e.g. Maharashtra"
                required
                value={address.state}
                onChange={(e) => setAddress({ ...address, state: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="checkout-postal">
                Postal Code
              </label>
              <input
                id="checkout-postal"
                className="input"
                placeholder="e.g. 400001"
                required
                value={address.postalCode}
                onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="checkout-country">
                Country
              </label>
              <input
                id="checkout-country"
                className="input"
                placeholder="India"
                required
                value={address.country}
                onChange={(e) => setAddress({ ...address, country: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="checkout-phone">
              Phone Number
            </label>
            <input
              id="checkout-phone"
              className="input"
              type="tel"
              placeholder="+91 98765 43210"
              required
              value={address.phone}
              onChange={(e) => setAddress({ ...address, phone: e.target.value })}
            />
          </div>

          <div
            style={{
              marginTop: '1.5rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid var(--border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                marginBottom: '0.85rem',
              }}
            >
              <span
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  background: 'var(--accent)',
                  color: 'var(--accent-text)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CreditCard size={17} />
              </span>
              <h2 style={{ fontSize: '1.15rem' }}>Payment Method</h2>
            </div>

            <div className="form-group" style={{ marginBottom: '1.35rem' }}>
              <label className="form-label" htmlFor="checkout-payment">
                Simulated Payment Gateway
              </label>
              <select
                id="checkout-payment"
                className="select"
                value={paymentToken}
                onChange={(e) => setPaymentToken(e.target.value)}
              >
                <option value="test_card_success">Test Card — Instant Approval</option>
                <option value="fail">Test Card — Simulate Declined Payment</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.78rem 1.2rem', fontSize: '0.95rem' }}
            disabled={submitting}
          >
            <Lock size={16} />
            <span>
              {submitting ? 'Processing Payment...' : `Pay ₹${formatINR(subtotal)} & Place Order`}
            </span>
          </button>
        </form>

        <div className="card" style={{ padding: '1.75rem', position: 'sticky', top: '5.5rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1.1rem',
            }}
          >
            <h2 style={{ fontSize: '1.2rem' }}>Order Summary</h2>
            <span className="badge-count">
              {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {items.map((item) => (
              <div
                key={item.productId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  paddingBottom: '0.75rem',
                  borderBottom: '1px solid var(--border)',
                  fontSize: '0.92rem',
                }}
              >
                <div>
                  <p style={{ fontWeight: 600, color: 'var(--text)' }}>{item.name}</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    Qty: {item.quantity} × ₹{formatINR(item.price)}
                  </p>
                </div>
                <strong style={{ whiteSpace: 'nowrap' }}>
                  ₹{formatINR(item.price * item.quantity)}
                </strong>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.55rem',
              marginTop: '1rem',
              fontSize: '0.9rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
              <span>Subtotal</span>
              <span>₹{formatINR(subtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--muted)' }}>Delivery</span>
              <span
                style={{
                  background: 'var(--tertiary)',
                  color: 'var(--tertiary-text)',
                  padding: '0.12rem 0.55rem',
                  borderRadius: '999px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                FREE
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border)',
              fontSize: '1.2rem',
            }}
          >
            <strong>Total</strong>
            <strong>₹{formatINR(subtotal)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}