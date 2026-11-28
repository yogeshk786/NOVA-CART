export default function OrdersTable({ orders, onStatusChange }) {
  if (!orders.length) {
    return (
      <div className="card">
        <p style={{ color: 'var(--muted)' }}>No customer orders found yet.</p>
      </div>
    );
  }

  return (
    <div className="card table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Customer</th>
            <th>Items</th>
            <th>Total</th>
            <th>Payment</th>
            <th>Order Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order._id}>
              <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>{order._id.slice(-8)}</td>
              <td>
                <div>{order.customer?.name || order.shippingAddress?.fullName}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{order.customer?.email}</div>
              </td>
              <td>
                {order.items.map((item, idx) => (
                  <div key={idx} style={{ fontSize: '0.85rem' }}>
                    {item.name} × {item.quantity}
                  </div>
                ))}
              </td>
              <td>
                <strong>₹{order.totalAmount.toFixed(2)}</strong>
              </td>
              <td>
                <span className={`status-pill ${order.paymentStatus === 'paid' ? 'pill-green' : 'pill-red'}`}>
                  {order.paymentStatus}
                </span>
              </td>
              <td>
                <select
                  className="select"
                  style={{ minWidth: '130px', padding: '0.35rem 0.5rem' }}
                  value={order.orderStatus}
                  onChange={(e) => onStatusChange(order._id, e.target.value)}
                >
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </td>
              <td style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                {new Date(order.createdAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
