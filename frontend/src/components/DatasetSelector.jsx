import { useState, useRef, useEffect } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import { ChevronDown, Database } from 'lucide-react';

function formatLabel(id, username) {
  if (!id) return '';
  let name = id;
  if (username && id.startsWith(username + '_')) {
    name = id.substring(username.length + 1);
  }
  return name.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export default function DatasetSelector() {
  const { selectedDataset, setSelectedDataset } = useChat();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  const allowed = user?.allowed_datasets || [];
  const datasets = allowed.map(id => ({ id, label: formatLabel(id, user?.username) }));
  
  // Auto-select first if none selected and datasets available
  useEffect(() => {
    if (datasets.length > 0 && !datasets.find((d) => d.id === selectedDataset)) {
      setSelectedDataset(datasets[0].id);
    }
  }, [datasets, selectedDataset, setSelectedDataset]);

  const selected = datasets.find((d) => d.id === selectedDataset) || { id: '', label: 'No Datasets' };

  function toggleMenu() {
    if (datasets.length > 0) {
      setOpen((o) => !o);
    }
  }

  function handleSelect(dataset) {
    setSelectedDataset(dataset.id);
    setOpen(false);
  }

  return (
    <div ref={menuRef} style={{ position: 'relative' }}>
      <button
        onClick={toggleMenu}
        title="Select dataset"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '7px 10px',
          background: '#1a1a1a',
          border: '1px solid #2a2a2a',
          borderRadius: '8px',
          color: '#a1a1aa',
          cursor: 'pointer',
          fontSize: '0.8rem',
          transition: 'all 0.15s',
          whiteSpace: 'nowrap',
        }}
        onMouseOver={(e) => (e.currentTarget.style.borderColor = '#3f3f46')}
        onMouseOut={(e) => (e.currentTarget.style.borderColor = '#2a2a2a')}
      >
        <Database size={13} />
        <span style={{ color: '#d4d4d8' }}>{selected.label}</span>
        <ChevronDown size={12} style={{ transition: 'transform 0.15s', transform: open ? 'rotate(180deg)' : 'none' }} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            bottom: '44px',
            left: 0,
            background: '#111',
            border: '1px solid #2a2a2a',
            borderRadius: '8px',
            overflow: 'hidden',
            zIndex: 100,
            minWidth: '180px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.6)',
          }}
        >
          {datasets.map((d) => {
            const isSelected = d.id === selectedDataset;
            return (
              <button
                key={d.id}
                onClick={() => handleSelect(d)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '9px 14px',
                  background: isSelected ? '#1a1a1a' : 'transparent',
                  border: 'none',
                  color: isSelected ? '#fff' : '#a1a1aa',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  transition: 'background 0.1s',
                }}
                onMouseOver={(e) => !isSelected && (e.currentTarget.style.background = '#1f1f1f')}
                onMouseOut={(e) => !isSelected && (e.currentTarget.style.background = 'transparent')}
              >
                {d.label}
                {isSelected && (
                  <span style={{ marginLeft: '8px', color: '#52525b', fontSize: '0.7rem' }}>✓</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
