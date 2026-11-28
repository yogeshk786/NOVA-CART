import { useEffect, useState } from 'react';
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

  return (
    <div className="container">
      <h1 style={{ marginBottom: '1rem' }}>My Order History</h1>
      <Alert message={error} />

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--muted)' }}>You have not placed any orders yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {orders.map((order) => (
            <div key={order._id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div>
                  <strong>Order #{order._id.slice(-8)}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                    {new Date(order.createdAt).toLocaleString()}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span className={`status-pill ${order.paymentStatus === 'paid' ? 'pill-green' : 'pill-red'}`}>
                    {order.paymentStatus}
                  </span>
                  <span className="status-pill pill-amber">{order.orderStatus}</span>
                </div>
              </div>

              {order.items.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', padding: '0.2rem 0' }}>
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}

              <div style={{ borderTop: '1px solid var(--border)', marginTop: '0.6rem', paddingTop: '0.6rem', display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                  Ship to: {order.shippingAddress.street}, {order.shippingAddress.city}
                </span>
                <strong>Total: ${order.totalAmount.toFixed(2)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
