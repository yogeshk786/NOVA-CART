import { useState } from 'react';
import { Link } from 'react-router-dom';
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
    country: '',
    phone: '',
  });
  const [paymentToken, setPaymentToken] = useState('test_card_success');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  if (confirmedOrder) {
    return (
      <div className="container">
        <div className="card" style={{ maxWidth: '640px', margin: '1rem auto' }}>
          <div className="alert alert-success">Order confirmed! Thank you for shopping with NovaCart.</div>
          <h2 style={{ marginBottom: '0.5rem' }}>Order #{confirmedOrder._id.slice(-8)}</h2>
          <p style={{ color: 'var(--muted)', marginBottom: '1rem' }}>
            Payment Status: <strong>{confirmedOrder.paymentStatus}</strong> · Total:{' '}
            <strong>₹{confirmedOrder.totalAmount.toFixed(2)}</strong>
          </p>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Link to="/orders" className="btn btn-primary">
              View Order History
            </Link>
            <Link to="/" className="btn btn-secondary">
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
        <div className="card">
          <p>Your cart is empty.</p>
          <Link to="/" className="btn btn-primary" style={{ marginTop: '0.75rem' }}>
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

  return (
    <div className="container">
      <h1 style={{ marginBottom: '1rem' }}>Checkout</h1>
      <Alert message={error} />

      <div className="detail-grid">
        <form className="card" onSubmit={handleSubmit}>
          <h2 style={{ marginBottom: '1rem' }}>Shipping Address</h2>

          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              className="input"
              required
              value={address.fullName}
              onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Street Address</label>
            <input
              className="input"
              required
              value={address.street}
              onChange={(e) => setAddress({ ...address, street: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label">City</label>
              <input
                className="input"
                required
                value={address.city}
                onChange={(e) => setAddress({ ...address, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">State</label>
              <input
                className="input"
                required
                value={address.state}
                onChange={(e) => setAddress({ ...address, state: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label">Postal Code</label>
              <input
                className="input"
                required
                value={address.postalCode}
                onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Country</label>
              <input
                className="input"
                required
                value={address.country}
                onChange={(e) => setAddress({ ...address, country: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              className="input"
              required
              value={address.phone}
              onChange={(e) => setAddress({ ...address, phone: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Simulated Payment Method</label>
            <select
              className="select"
              value={paymentToken}
              onChange={(e) => setPaymentToken(e.target.value)}
            >
              <option value="test_card_success">Test Card (Approved)</option>
              <option value="fail">Test Card (Simulate Payment Failure)</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Processing Payment...' : `Pay ₹${subtotal.toFixed(2)} & Place Order`}
          </button>
        </form>

        <div className="card" style={{ alignSelf: 'start' }}>
          <h2 style={{ marginBottom: '1rem' }}>Order Summary</h2>
          {items.map((item) => (
            <div
              key={item.productId}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '0.5rem 0',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <span>
                {item.name} × {item.quantity}
              </span>
              <strong>₹{(item.price * item.quantity).toFixed(2)}</strong>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem', fontSize: '1.15rem' }}>
            <strong>Total</strong>
            <strong>₹{subtotal.toFixed(2)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
