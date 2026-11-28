import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import apiClient from '../api/axiosClient';
import Alert from '../components/common/Alert';
import ProductFormModal from '../components/admin/ProductFormModal';
import BulkUploadPanel from '../components/admin/BulkUploadPanel';
import OrdersTable from '../components/admin/OrdersTable';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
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

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <h1>Admin Dashboard</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className={`btn ${activeTab === 'products' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('products')}
          >
            Products ({products.length})
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'orders' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('orders')}
          >
            Orders ({orders.length})
          </button>
        </div>
      </div>

      <Alert message={error} />

      {loading ? (
        <p>Loading dashboard...</p>
      ) : activeTab === 'products' ? (
        <>
          <BulkUploadPanel onUploaded={fetchAdminData} />

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2>Product Inventory</h2>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setEditingProduct(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={15} /> Add Product
              </button>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Price</th>
                    <th>Category</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product._id}>
                      <td>{product.name}</td>
                      <td>₹{product.price.toFixed(2)}</td>
                      <td>{product.category}</td>
                      <td>
                        <span className={`status-pill ${product.stock > 0 ? 'pill-green' : 'pill-red'}`}>
                          {product.stock}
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
                            <Pencil size={14} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteProduct(product)}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
