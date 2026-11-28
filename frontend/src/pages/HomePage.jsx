import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingCart } from 'lucide-react';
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
      <div style={{ marginBottom: '1.35rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.3rem', color: '#f8eed4' }}>Explore Products</h1>
        <p style={{ color: 'var(--muted)', fontSize: '0.95rem' }}>
          Browse our curated tech essentials or ask our AI Store Assistant in the corner for tailored recommendations.
        </p>
      </div>

      <div className="filters-bar">
        <div className="search-wrap">
          <Search size={16} />
          <input
            className="input"
            placeholder="Search products by name or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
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

      <div className="category-pills">
        <button
          type="button"
          className={`category-pill ${category === 'all' ? 'active' : ''}`}
          onClick={() => setCategory('all')}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`category-pill ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <Alert message={error} />

      {loading ? (
        <p style={{ color: 'var(--muted)' }}>Loading curated catalog...</p>
      ) : products.length === 0 ? (
        <div className="card">
          <p style={{ color: 'var(--muted)' }}>No products match your search criteria.</p>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product, index) => (
            <div key={product._id} className="product-card">
              <Link to={`/products/${product._id}`}>
                <img src={product.imageUrl} alt={product.name} className="product-img" />
              </Link>
              <div className="product-body">
                <span className="product-category">{product.category}</span>
                <Link to={`/products/${product._id}`} className="product-title">
                  {product.name}
                </Link>
                <div style={{ fontSize: '0.82rem', color: product.stock > 0 ? 'var(--muted)' : 'var(--danger)' }}>
                  {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                </div>
                <div className="product-price">₹{product.price.toFixed(2)}</div>
                <button
                  type="button"
                  className={`btn btn-sm ${index === 0 ? 'btn-primary' : 'btn-outline-gold'}`}
                  disabled={product.stock === 0}
                  onClick={() => addToCart(product, 1)}
                  style={{ marginTop: '0.45rem', width: '100%' }}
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
