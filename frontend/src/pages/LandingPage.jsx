import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#000',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
      }}
    >
      <h1 style={{ color: '#fff', fontSize: '2.5rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
        FlowChat
      </h1>
      <p style={{ color: '#71717a', fontSize: '1rem', marginBottom: '8px' }}>
        Conversational Business Intelligence
      </p>
      <button
        onClick={() => navigate('/login')}
        style={{
          background: '#fff',
          color: '#000',
          border: 'none',
          borderRadius: '8px',
          padding: '10px 28px',
          fontSize: '0.95rem',
          fontWeight: 600,
          cursor: 'pointer',
          transition: 'opacity 0.15s',
        }}
        onMouseOver={(e) => (e.target.style.opacity = '0.85')}
        onMouseOut={(e) => (e.target.style.opacity = '1')}
      >
        Login
      </button>
    </div>
  );
}
