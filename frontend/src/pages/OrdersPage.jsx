import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, MapPin, Calendar, ShoppingBag, ArrowRight } from 'lucide-react';
import apiClient from '../api/axiosClient';
import Alert from '../components/common/Alert';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient
      .get('/orders/my-orders')
      .then((res) => setOrders(res.data.data.orders || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load orders.'))
      .finally(() => setLoading(false));
  }, []);

  const formatINR = (amount) =>
    Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const getOrderStatusClass = (status) => {
    const normalized = String(status || '').toLowerCase();
    if (normalized === 'delivered') return 'pill-green';
    if (normalized === 'cancelled' || normalized === 'failed') return 'pill-red';
    return 'pill-amber';
  };

  return (
    <div className="container">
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
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: 'var(--secondary)',
              color: 'var(--secondary-text)',
              padding: '0.3rem 0.75rem',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              marginBottom: '0.55rem',
            }}
          >
            <Package size={14} />
            <span>Order Tracking</span>
          </div>
          <h1 style={{ fontSize: '1.9rem' }}>My Order History</h1>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: '0.2rem' }}>
            Review past purchases, payment receipts, and live delivery statuses.
          </p>
        </div>

        {orders.length > 0 && (
          <span className="badge-count" style={{ padding: '0.35rem 0.85rem', fontSize: '0.82rem' }}>
            {orders.length} {orders.length === 1 ? 'order' : 'orders'}
          </span>
        )}
      </div>

      <Alert message={error} />

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.75rem 1.5rem' }}>
          <p style={{ fontWeight: 600, color: 'var(--text)' }}>Loading your order history...</p>
        </div>
      ) : orders.length === 0 ? (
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
              width: '52px',
              height: '52px',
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
          <h2 style={{ fontSize: '1.35rem', marginBottom: '0.4rem' }}>No orders yet</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '1.35rem' }}>
            You haven&apos;t placed any orders yet. Explore our catalog or ask the AI assistant for
            personalized picks.
          </p>
          <Link to="/" className="btn btn-primary">
            <span>Explore Catalog</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {orders.map((order) => {
            const totalUnits = (order.items || []).reduce(
              (sum, item) => sum + (item.quantity || 1),
              0
            );

            return (
              <div key={order._id} className="card" style={{ padding: '1.5rem' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    paddingBottom: '1rem',
                    borderBottom: '1px solid var(--border)',
                    marginBottom: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '12px',
                        background: 'var(--secondary)',
                        color: 'var(--secondary-text)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Package size={19} />
                    </span>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <strong
                          style={{
                            fontFamily: 'JetBrains Mono, monospace',
                            fontSize: '0.98rem',
                          }}
                        >
                          Order #{order._id.slice(-8).toUpperCase()}
                        </strong>
                        <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                          · {totalUnits} {totalUnits === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.82rem',
                          color: 'var(--muted)',
                          marginTop: '0.2rem',
                        }}
                      >
                        <Calendar size={13} />
                        <span>
                          {new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span
                      className={`status-pill ${
                        order.paymentStatus === 'paid' ? 'pill-green' : 'pill-red'
                      }`}
                    >
                      Payment: {order.paymentStatus}
                    </span>
                    <span className={`status-pill ${getOrderStatusClass(order.orderStatus)}`}>
                      {order.orderStatus}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    padding: '0.85rem 1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.55rem',
                  }}
                >
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '1rem',
                        fontSize: '0.92rem',
                      }}
                    >
                      <div>
                        <span style={{ fontWeight: 600, color: 'var(--text)' }}>{item.name}</span>
                        <span style={{ color: 'var(--muted)', marginLeft: '0.45rem', fontSize: '0.84rem' }}>
                          × {item.quantity}
                        </span>
                      </div>
                      <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                        ₹{formatINR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    marginTop: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      fontSize: '0.85rem',
                      color: 'var(--muted)',
                    }}
                  >
                    <MapPin size={15} style={{ color: 'var(--secondary-text)', flexShrink: 0 }} />
                    <span>
                      Ship to: {order.shippingAddress?.street}, {order.shippingAddress?.city}
                      {order.shippingAddress?.postalCode ? ` - ${order.shippingAddress.postalCode}` : ''}
                    </span>
                  </div>

                  <div style={{ fontSize: '1.05rem', color: 'var(--text)' }}>
                    <span style={{ fontSize: '0.86rem', color: 'var(--muted)', marginRight: '0.45rem' }}>
                      Total:
                    </span>
                    <strong style={{ fontFamily: 'Manrope, Inter, sans-serif' }}>
                      ₹{formatINR(order.totalAmount)}
                    </strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}