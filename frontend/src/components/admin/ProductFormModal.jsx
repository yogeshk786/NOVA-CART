import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import apiClient from '../../api/axiosClient';
import Alert from '../common/Alert';

export default function ProductFormModal({ product, onClose, onSave }) {
  const [form, setForm] = useState({
    name: '',
    price: '',
    description: '',
    category: '',
    stock: '',
    imageUrl: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || '',
        price: product.price ?? '',
        description: product.description || '',
        category: product.category || '',
        stock: product.stock ?? '',
        imageUrl: product.imageUrl || '',
      });
    }
  }, [product]);

  async function handleGenerateWithAI() {
    if (!form.name.trim()) {
      setError('Enter a product name first so AI can generate its description and category.');
      return;
    }

    setError('');
    setGenerating(true);
    try {
      const res = await apiClient.post('/chat/generate-copy', {
        name: form.name.trim(),
        imageUrl: form.imageUrl.trim(),
      });
      const ai = res.data?.data || {};
      setForm((prev) => ({
        ...prev,
        description: ai.description || prev.description,
        category: ai.category || prev.category,
        price: prev.price || ai.suggestedPrice || '',
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'AI copy generation failed.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!imageFile && !form.imageUrl.trim()) {
      setError('Please provide an Image URL or upload an image file.');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', form.name.trim());
      formData.append('price', form.price);
      formData.append('description', form.description.trim());
      formData.append('category', form.category.trim());
      formData.append('stock', form.stock);
      if (imageFile) {
        formData.append('image', imageFile);
      } else {
        formData.append('imageUrl', form.imageUrl.trim());
      }

      await onSave(formData, product?._id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <h2 style={{ marginBottom: '1rem' }}>{product ? 'Edit Product' : 'Add New Product'}</h2>
        <Alert message={error} />

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Name</label>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleGenerateWithAI}
                disabled={generating || !form.name.trim()}
                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem' }}
              >
                <Sparkles size={14} color="#d4af37" />
                {generating ? 'Generating...' : 'Auto-Generate with AI'}
              </button>
            </div>
            <input
              className="input"
              required
              placeholder="e.g., NovaPulse ANC Wireless Earbuds"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label">Price (₹)</label>
              <input
                className="input"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Stock Quantity</label>
              <input
                className="input"
                type="number"
                min="0"
                required
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <input
              className="input"
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="textarea"
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Image URL</label>
            <input
              className="input"
              type="url"
              placeholder="https://example.com/product.jpg"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              disabled={Boolean(imageFile)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Or Upload Image File</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}