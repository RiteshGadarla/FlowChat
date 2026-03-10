import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export default function UserMenu({ username }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div ref={menuRef} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 10px',
          background: open ? '#1a1a1a' : 'transparent',
          border: '1px solid transparent',
          borderRadius: '8px',
          color: '#a1a1aa',
          cursor: 'pointer',
          fontSize: '0.875rem',
          width: '100%',
          transition: 'all 0.15s',
        }}
        onMouseOver={(e) => (e.currentTarget.style.background = '#111')}
        onMouseOut={(e) => !open && (e.currentTarget.style.background = 'transparent')}
      >
        {/* Avatar */}
        <div
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: '#2a2a2a',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <User size={14} color="#71717a" />
        </div>
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: '#d4d4d8',
            fontWeight: 500,
          }}
        >
          {username}
        </span>
      </button>

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: 'absolute',
            bottom: '44px',
            left: 0,
            right: 0,
            background: '#111',
            border: '1px solid #2a2a2a',
            borderRadius: '8px',
            overflow: 'hidden',
            zIndex: 100,
            boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
          }}
        >
          <button
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 14px',
              background: 'transparent',
              border: 'none',
              color: '#f87171',
              cursor: 'pointer',
              fontSize: '0.875rem',
              width: '100%',
              textAlign: 'left',
              transition: 'background 0.15s',
            }}
            onMouseOver={(e) => (e.currentTarget.style.background = '#1a1a1a')}
            onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
