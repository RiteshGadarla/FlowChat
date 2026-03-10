import { useState, useRef } from 'react';
import { Upload, X, Check, Loader } from 'lucide-react';
import api from '../services/api';

export default function DatasetUpload({ onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [datasetName, setDatasetName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  function handleFileSelect(e) {
    const selected = e.target.files[0];
    if (selected && selected.name.endsWith('.csv')) {
      setFile(selected);
      setError(null);
      // Auto-fill dataset name from filename if empty
      if (!datasetName) {
        setDatasetName(selected.name.replace('.csv', ''));
      }
    } else {
      setError("Only CSV files are allowed");
      setFile(null);
    }
  }

  async function uploadDataset() {
    if (!file || !datasetName) {
      setError("Please provide both a file and a name.");
      return;
    }

    setUploading(true);
    setError(null);
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', datasetName);

    try {
      const res = await api.post('/upload-dataset', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      if (res.data?.dataset) {
        setFile(null);
        setDatasetName('');
        if (onUploadSuccess) onUploadSuccess(res.data.dataset);
      }
    } catch (err) {
      setError(err.response?.data?.detail || err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div style={{
      background: '#111',
      border: '1px solid #2a2a2a',
      borderRadius: '8px',
      padding: '16px',
      marginBottom: '16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#e4e4e7', fontWeight: 500 }}>Upload Dataset</h3>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <input 
          type="text" 
          value={datasetName}
          onChange={(e) => setDatasetName(e.target.value)}
          placeholder="Dataset name (e.g. sales_data)"
          style={{
            background: '#000',
            border: '1px solid #2a2a2a',
            padding: '8px 12px',
            borderRadius: '6px',
            color: '#fff',
            fontSize: '0.85rem'
          }}
          disabled={uploading}
        />
        
        <div style={{ display: 'flex', gap: '8px' }}>
          <input 
            type="file" 
            accept=".csv" 
            ref={fileInputRef}
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            style={{
              flex: 1,
              background: '#1a1a1a',
              border: '1px solid #2a2a2a',
              padding: '8px 12px',
              borderRadius: '6px',
              color: file ? '#a1a1aa' : '#71717a',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              fontSize: '0.85rem'
            }}
            disabled={uploading}
          >
            {file ? (
              <>
                <Check size={14} color="#4ade80" />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {file.name}
                </span>
              </>
            ) : (
              'Select CSV File'
            )}
          </button>
          
          <button 
            onClick={uploadDataset}
            disabled={!file || !datasetName || uploading}
            style={{
              background: file && datasetName && !uploading ? '#fff' : '#1a1a1a',
              color: file && datasetName && !uploading ? '#000' : '#52525b',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '6px',
              cursor: file && datasetName && !uploading ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              fontWeight: 500,
              transition: 'all 0.2s'
            }}
          >
            {uploading ? <Loader size={14} className="spin" /> : <Upload size={14} />}
            Upload
          </button>
        </div>
        
        {error && <p style={{ color: '#f87171', fontSize: '0.75rem', margin: 0 }}>{error}</p>}
      </div>
    </div>
  );
}
