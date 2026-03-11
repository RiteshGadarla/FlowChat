import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Upload } from 'lucide-react';
import api from '../services/api';

export default function DatasetModal({ isOpen, onClose }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type !== 'text/csv' && !selectedFile.name.endsWith('.csv')) {
      setError('Please select a valid CSV file.');
      setFile(null);
      return;
    }
    setError(null);
    setFile(selectedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !name) {
      setError('Name and CSV file are required.');
      return;
    }

    setIsLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    if (description) {
      formData.append('description', description);
    }

    try {
      const response = await api.post('/api/datasets/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const data = response.data;

      alert(`Dataset uploaded successfully!\n\nAI Description: ${data.description}`);
      
      // Update local storage directly to add allowed dataset for immediate UI response
      const savedUserStr = localStorage.getItem('flowchat_user');
      if (savedUserStr) {
        try {
          const userObj = JSON.parse(savedUserStr);
          if (!userObj.allowed_datasets) userObj.allowed_datasets = [];
          if (!userObj.allowed_datasets.includes(data.table_name)) {
             userObj.allowed_datasets.push(data.table_name);
             localStorage.setItem('flowchat_user', JSON.stringify(userObj));
             // Dispatch a storage event or reload so that DatasetSelector picks it up
             window.dispatchEvent(new Event('storage'));
             // The cleanest non-redux way to force AuthContext update is a soft refresh
             window.location.reload();
          }
        } catch(e) {}
      }

      onClose();
      // Reset form
      setName('');
      setDescription('');
      setFile(null);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || err.message || 'An error occurred during upload.');
    } finally {
      setIsLoading(false);
    }
  };

  return createPortal(
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      background: 'rgba(0, 0, 0, 0.6)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999, // Extremely high zIndex to ensure it appears on top of everything
    }}>
      <div style={{
        background: '#1a1a1a',
        border: '1px solid #2a2a2a',
        borderRadius: '12px',
        width: '100%',
        maxWidth: '450px',
        padding: '24px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.2)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, color: '#fff', fontSize: '1.25rem', fontWeight: 600 }}>Add Dataset</h2>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#a1a1aa',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px',
            }}
            onMouseOver={(e) => (e.currentTarget.style.background = '#2a2a2a')}
            onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div style={{ padding: '10px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '6px', color: '#f87171', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          <div>
            <label style={{ display: 'block', color: '#d4d4d8', fontSize: '0.875rem', marginBottom: '6px', fontWeight: 500 }}>Dataset Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sales Data 2023"
              required
              style={{
                width: '100%',
                padding: '10px 12px',
                background: '#0a0a0a',
                border: '1px solid #2a2a2a',
                borderRadius: '6px',
                color: '#fff',
                fontSize: '0.9rem',
                outline: 'none',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#3b82f6')}
              onBlur={(e) => (e.currentTarget.style.borderColor = '#2a2a2a')}
            />
          </div>

          <div>
            <label style={{ display: 'block', color: '#d4d4d8', fontSize: '0.875rem', marginBottom: '6px', fontWeight: 500 }}>CSV File *</label>
            <div style={{
              border: '1px dashed #3f3f46',
              borderRadius: '6px',
              padding: '20px',
              textAlign: 'center',
              background: file ? '#111827' : '#0a0a0a',
              cursor: 'pointer',
              position: 'relative'
            }}>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                required
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  opacity: 0,
                  cursor: 'pointer'
                }}
              />
              <Upload size={24} color={file ? '#3b82f6' : '#71717a'} style={{ margin: '0 auto 8px' }} />
              <div style={{ color: file ? '#fff' : '#a1a1aa', fontSize: '0.875rem', fontWeight: 500 }}>
                {file ? file.name : 'Click or drag drop CSV file here'}
              </div>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', color: '#d4d4d8', fontSize: '0.875rem', marginBottom: '6px', fontWeight: 500 }}>Description (Optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide some context about this data for the AI..."
              rows={3}
              style={{
                width: '100%',
                padding: '10px 12px',
                background: '#0a0a0a',
                border: '1px solid #2a2a2a',
                borderRadius: '6px',
                color: '#fff',
                fontSize: '0.9rem',
                outline: 'none',
                resize: 'none',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#3b82f6')}
              onBlur={(e) => (e.currentTarget.style.borderColor = '#2a2a2a')}
            />
          </div>

          <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              style={{
                padding: '10px 16px',
                background: 'transparent',
                border: '1px solid #2a2a2a',
                borderRadius: '6px',
                color: '#d4d4d8',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                fontSize: '0.875rem',
                fontWeight: 500,
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !file || !name}
              style={{
                padding: '10px 16px',
                background: isLoading || !file || !name ? '#1e3a8a' : '#2563eb',
                border: 'none',
                borderRadius: '6px',
                color: '#fff',
                cursor: isLoading || !file || !name ? 'not-allowed' : 'pointer',
                fontSize: '0.875rem',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              {isLoading ? (
                <>Processing...</>
              ) : (
                <>Upload Dataset</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
