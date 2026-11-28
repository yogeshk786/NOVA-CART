import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeFromCart } = useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <h2 style={{ marginBottom: '0.5rem' }}>Your cart is empty</h2>
          <p style={{ color: 'var(--muted)', marginBottom: '1rem' }}>
            Explore our catalog and add some products to get started.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 style={{ marginBottom: '1rem' }}>Shopping Cart</h1>

      <div className="card table-wrap" style={{ marginBottom: '1.25rem' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
              <th>Remove</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.productId}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      style={{ width: '52px', height: '52px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                    <Link to={`/products/${item.productId}`} style={{ fontWeight: 600 }}>
                      {item.name}
                    </Link>
                  </div>
                </td>
                <td>₹{item.price.toFixed(2)}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                    >
                      <Minus size={14} />
                    </button>
                    <span style={{ minWidth: '24px', textAlign: 'center' }}>{item.quantity}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={item.quantity >= item.stock}
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </td>
                <td>
                  <strong>₹{(item.price * item.quantity).toFixed(2)}</strong>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeFromCart(item.productId)}
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Running Total</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>₹{subtotal.toFixed(2)}</div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/checkout')}>
          Proceed to Checkout
        </button>
      </div>
    </div>
  );
}
