import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart } from 'lucide-react';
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
    apiClient
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data.data.product))
      .catch((err) => setError(err.response?.data?.message || 'Product not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  function handleAdd() {
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  if (loading) return <div className="container">Loading product...</div>;
  if (error) {
    return (
      <div className="container">
        <Alert message={error} />
        <Link to="/" className="btn btn-secondary">
          Back to Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <Link to="/" className="nav-link" style={{ marginBottom: '1rem' }}>
        <ArrowLeft size={16} /> Back to Catalog
      </Link>

      <div className="card detail-grid">
        <img
          src={product.imageUrl}
          alt={product.name}
          style={{ width: '100%', maxHeight: '380px', objectFit: 'cover', borderRadius: '8px' }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <span className="product-category">{product.category}</span>
          <h1>{product.name}</h1>
          <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>${product.price.toFixed(2)}</div>
          <p style={{ color: 'var(--muted)' }}>{product.description}</p>
          <div style={{ fontWeight: 600, color: product.stock > 0 ? 'var(--success)' : 'var(--danger)' }}>
            {product.stock > 0 ? `${product.stock} units available` : 'Currently out of stock'}
          </div>

          {product.stock > 0 && (
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginTop: '0.5rem' }}>
              <input
                type="number"
                className="input"
                style={{ width: '90px' }}
                min={1}
                max={product.stock}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(product.stock, Number(e.target.value) || 1)))}
              />
              <button type="button" className="btn btn-primary" onClick={handleAdd}>
                <ShoppingCart size={16} />
                {added ? 'Added to Cart!' : 'Add to Cart'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
