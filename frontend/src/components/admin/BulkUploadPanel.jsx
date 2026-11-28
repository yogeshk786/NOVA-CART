import { useState } from 'react';
import { Upload } from 'lucide-react';
import apiClient from '../../api/axiosClient';
import Alert from '../common/Alert';

export default function BulkUploadPanel({ onUploaded }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) {
      setError('Please select a .xlsx or .csv file first.');
      return;
    }

    setError('');
    setReport(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post('/products/bulk-upload', formData);
      setReport(res.data.data);
      setFile(null);
      onUploaded?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="card" style={{ marginBottom: '1.5rem' }}>
      <h3 style={{ marginBottom: '0.4rem' }}>Bulk Product Upload (.xlsx / .csv)</h3>
      <p style={{ fontSize: '0.88rem', color: 'var(--muted)', marginBottom: '0.9rem' }}>
        Required columns: <code>name, price, description, category, stock, imageUrl</code>. Valid rows are saved
        even if some rows fail validation.
      </p>

      <Alert message={error} />

      <form onSubmit={handleUpload} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          type="file"
          accept=".xlsx,.csv"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={uploading || !file}>
          <Upload size={15} />
          {uploading ? 'Uploading...' : 'Upload Spreadsheet'}
        </button>
      </form>

      {report && (
        <div style={{ marginTop: '1rem' }}>
          <div className="alert alert-success">
            Processed {report.totalRows} rows: <strong>{report.successCount} succeeded</strong>,{' '}
            <strong>{report.failureCount} failed</strong>.
          </div>

          <div className="table-wrap" style={{ maxHeight: '240px', overflowY: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Product</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {report.results.map((item, idx) => (
                  <tr key={idx}>
                    <td>{item.row}</td>
                    <td>{item.name}</td>
                    <td>
                      <span className={`status-pill ${item.status === 'success' ? 'pill-green' : 'pill-red'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>{item.error || 'Imported successfully'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
