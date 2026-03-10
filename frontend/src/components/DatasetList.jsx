import { useState, useEffect } from 'react';
import { useChat } from '../context/ChatContext';
import { Database, Plus } from 'lucide-react';
import api from '../services/api';
import DatasetUpload from './DatasetUpload';

export default function DatasetList() {
  const { selectedDataset, setSelectedDataset } = useChat();
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);

  async function fetchDatasets() {
    try {
      const res = await api.get('/datasets');
      setDatasets(res.data || []);
      // Auto-select first if none selected
      if (res.data && res.data.length > 0 && !selectedDataset) {
        setSelectedDataset(res.data[0].name); // Use the name or table_name
      }
    } catch (err) {
      console.error('Failed to fetch datasets:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDatasets();
  }, [selectedDataset]); // fetch on mount

  const handleUploadSuccess = (newDataset) => {
    setShowUpload(false);
    setDatasets(prev => [newDataset, ...prev]);
    setSelectedDataset(newDataset.name);
  };

  return (
    <div style={{ marginTop: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', padding: '0 4px' }}>
        <span style={{ fontSize: '0.85rem', color: '#a1a1aa', fontWeight: 500 }}>Available Datasets</span>
        <button
          onClick={() => setShowUpload(!showUpload)}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#71717a',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.75rem'
          }}
        >
          <Plus size={12} />
          {showUpload ? 'Cancel' : 'Upload Dataset'}
        </button>
      </div>

      {showUpload && <DatasetUpload onUploadSuccess={handleUploadSuccess} />}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {loading ? (
          <span style={{ color: '#52525b', fontSize: '0.8rem', padding: '4px' }}>Loading datasets...</span>
        ) : datasets.length === 0 ? (
          <span style={{ color: '#52525b', fontSize: '0.8rem', padding: '4px' }}>No datasets available. Please upload one.</span>
        ) : (
          datasets.map(d => {
            // Using d.name as the identifier because orchestrator uses database_name or selectedDataset
            const isSelected = selectedDataset === d.name || selectedDataset === d.table_name;
            return (
              <button
                key={d.name}
                onClick={() => setSelectedDataset(d.name)}
                style={{
                  background: isSelected ? '#fff' : '#1a1a1a',
                  color: isSelected ? '#000' : '#a1a1aa',
                  border: `1px solid ${isSelected ? '#fff' : '#2a2a2a'}`,
                  borderRadius: '16px',
                  padding: '6px 12px',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s'
                }}
              >
                <Database size={12} />
                {d.name}{!d.name.endsWith('.csv') ? '.csv' : ''}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
