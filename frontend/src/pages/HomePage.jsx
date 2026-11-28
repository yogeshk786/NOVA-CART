import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import apiClient from '../api/axiosClient';
import { useCart } from '../context/CartContext';
import Alert from '../components/common/Alert';

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addToCart } = useCart();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = {};
    if (search.trim()) params.search = search.trim();
    if (category !== 'all') params.category = category;
    if (sort !== 'newest') params.sort = sort;

    apiClient
      .get('/products', { params })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.data.products || []);
        setCategories(res.data.data.categories || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, category, sort]);

  return (
    <div className="container">
      <div style={{ marginBottom: '1.25rem' }}>
        <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Explore Products</h1>
        <p style={{ color: 'var(--muted)' }}>Browse our catalog or ask our AI Store Assistant in the corner.</p>
      </div>

      <div className="filters-bar">
        <input
          className="input"
          placeholder="Search products by name or keyword..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="name_asc">Name: A to Z</option>
        </select>
      </div>

      <Alert message={error} />

      {loading ? (
        <p>Loading catalog...</p>
      ) : products.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--muted)' }}>No products match your search criteria.</p>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <div key={product._id} className="product-card">
              <Link to={`/products/${product._id}`}>
                <img src={product.imageUrl} alt={product.name} className="product-img" />
              </Link>
              <div className="product-body">
                <span className="product-category">{product.category}</span>
                <Link to={`/products/${product._id}`} className="product-title">
                  {product.name}
                </Link>
                <div style={{ fontSize: '0.82rem', color: product.stock > 0 ? 'var(--success)' : 'var(--danger)' }}>
                  {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                </div>
                <div className="product-price">${product.price.toFixed(2)}</div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={product.stock === 0}
                  onClick={() => addToCart(product, 1)}
                  style={{ marginTop: '0.5rem' }}
                >
                  <ShoppingCart size={15} />
                  {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
