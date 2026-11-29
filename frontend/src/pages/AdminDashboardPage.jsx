import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  IndianRupee,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import apiClient from '../api/axiosClient';
import Alert from '../components/common/Alert';
import ProductFormModal from '../components/admin/ProductFormModal';
import BulkUploadPanel from '../components/admin/BulkUploadPanel';
import OrdersTable from '../components/admin/OrdersTable';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [inventorySearch, setInventorySearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  async function fetchAdminData() {
    setLoading(true);
    setError('');
    try {
      const [prodRes, ordRes] = await Promise.all([
        apiClient.get('/products', { params: { limit: 100 } }),
        apiClient.get('/orders'),
      ]);
      setProducts(prodRes.data.data.products || []);
      setOrders(ordRes.data.data.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin dashboard data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAdminData();
  }, []);

  async function handleSaveProduct(formData, productId) {
    if (productId) {
      await apiClient.put(`/products/${productId}`, formData);
    } else {
      await apiClient.post('/products', formData);
    }
    await fetchAdminData();
  }

  async function handleDeleteProduct(product) {
    const confirmed = window.confirm(`Are you sure you want to delete "${product.name}"?`);
    if (!confirmed) return;
    try {
      await apiClient.delete(`/products/${product._id}`);
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product.');
    }
  }

  async function handleOrderStatusChange(orderId, orderStatus) {
    try {
      const res = await apiClient.patch(`/orders/${orderId}`, { orderStatus });
      const updated = res.data.data.order;
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update order status.');
    }
  }

  const stats = useMemo(() => {
    const lowStockCount = products.filter((p) => Number(p.stock) <= 10).length;
    const totalRevenue = orders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    return { lowStockCount, totalRevenue };
  }, [products, orders]);

  const filteredProducts = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
    );
  }, [products, inventorySearch]);

  const formatINR = (amount) =>
    Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="container">
      {/* Header & Tab Switcher */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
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
            <ShieldCheck size={14} />
            <span>Store Operations</span>
          </div>
          <h1 style={{ fontSize: '1.9rem' }}>Admin Dashboard</h1>
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginTop: '0.2rem' }}>
            Manage catalog inventory, bulk CSV uploads, and customer fulfillment.
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '14px',
            padding: '0.3rem',
            gap: '0.35rem',
            boxShadow: 'var(--shadow)',
          }}
        >
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'products' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ border: 'none' }}
            onClick={() => setActiveTab('products')}
          >
            <Package size={15} />
            <span>Products ({products.length})</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${activeTab === 'orders' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ border: 'none' }}
            onClick={() => setActiveTab('orders')}
          >
            <ShoppingBag size={15} />
            <span>Orders ({orders.length})</span>
          </button>
        </div>
      </div>

      {/* Pastel Summary Metric Cards */}
      {!loading && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
            marginBottom: '1.5rem',
          }}
        >
          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.95rem', padding: '1.15rem' }}>
            <span
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'var(--secondary)',
                color: 'var(--secondary-text)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Package size={20} />
            </span>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>Catalog SKUs</div>
              <div style={{ fontFamily: 'Manrope, Inter, sans-serif', fontSize: '1.4rem', fontWeight: 800 }}>
                {products.length}
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.95rem', padding: '1.15rem' }}>
            <span
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'var(--tertiary)',
                color: 'var(--tertiary-text)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IndianRupee size={20} />
            </span>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>Paid Revenue</div>
              <div style={{ fontFamily: 'Manrope, Inter, sans-serif', fontSize: '1.4rem', fontWeight: 800 }}>
                ₹{formatINR(stats.totalRevenue)}
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.95rem', padding: '1.15rem' }}>
            <span
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'var(--accent)',
                color: 'var(--accent-text)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AlertTriangle size={20} />
            </span>
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>Low Stock (≤10)</div>
              <div style={{ fontFamily: 'Manrope, Inter, sans-serif', fontSize: '1.4rem', fontWeight: 800 }}>
                {stats.lowStockCount}
              </div>
            </div>
          </div>
        </div>
      )}

      <Alert message={error} />

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <p style={{ fontWeight: 600, color: 'var(--text)' }}>Loading admin workspace...</p>
        </div>
      ) : activeTab === 'products' ? (
        <>
          <div style={{ marginBottom: '1.25rem' }}>
            <BulkUploadPanel onUploaded={fetchAdminData} />
          </div>

          <div className="card" style={{ padding: '1.5rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.85rem',
                marginBottom: '1.15rem',
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.25rem' }}>Product Inventory</h2>
                <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                  Showing {filteredProducts.length} of {products.length} items
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="search-wrap" style={{ minWidth: '230px' }}>
                  <Search size={15} />
                  <input
                    className="input"
                    style={{ paddingTop: '0.48rem', paddingBottom: '0.48rem', fontSize: '0.85rem' }}
                    placeholder="Filter by name or category..."
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setEditingProduct(null);
                    setModalOpen(true);
                  }}
                >
                  <Plus size={15} />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Category</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)', padding: '2rem' }}>
                        No products match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product) => (
                      <tr key={product._id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                            {product.imageUrl && (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                style={{
                                  width: '40px',
                                  height: '40px',
                                  borderRadius: '8px',
                                  objectFit: 'cover',
                                  background: 'var(--secondary)',
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <span style={{ fontWeight: 600, color: 'var(--text)' }}>{product.name}</span>
                          </div>
                        </td>
                        <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                          ₹{formatINR(product.price)}
                        </td>
                        <td>
                          <span className="product-category">{product.category}</span>
                        </td>
                        <td>
                          <span
                            className={`status-pill ${
                              product.stock === 0
                                ? 'pill-red'
                                : product.stock <= 10
                                  ? 'pill-amber'
                                  : 'pill-green'
                            }`}
                          >
                            {product.stock === 0 ? 'Out of stock' : `${product.stock} in stock`}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.45rem' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setEditingProduct(product);
                                setModalOpen(true);
                              }}
                            >
                              <Pencil size={14} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteProduct(product)}
                            >
                              <Trash2 size={14} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <OrdersTable orders={orders} onStatusChange={handleOrderStatusChange} />
      )}

      {modalOpen && (
        <ProductFormModal
          product={editingProduct}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveProduct}
        />
      )}
    </div>
  );
}