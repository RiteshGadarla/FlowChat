import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  // ── Original logic — untouched ────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username.trim(), password);
      navigate('/chat');
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = (field) => ({
    width: '100%',
    background: 'rgba(255,255,255,0.05)',
    border: `1px solid ${focusedField === field ? 'rgba(129,140,248,0.6)' : 'rgba(255,255,255,0.1)'}`,
    borderRadius: '10px',
    padding: '12px 14px',
    color: '#f1f5f9',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    boxSizing: 'border-box',
    boxShadow: focusedField === field ? '0 0 0 3px rgba(129,140,248,0.14)' : 'none',
    fontFamily: 'inherit',
  });

  return (
    <>
      <style>{`
        /* Fonts loaded via <link> in index.html for reliability.
           Fallbacks work fine if fonts are unavailable. */
        @keyframes orb-drift {
          0%   { transform: translate(0px, 0px); }
          50%  { transform: translate(28px, 18px); }
          100% { transform: translate(0px, 0px); }
        }
        @keyframes card-in {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0px); }
        }
        @keyframes spin-ring {
          to { transform: rotate(360deg); }
        }
        .login-root *, .login-root *::before, .login-root *::after {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        .login-root input::placeholder { color: #475569; }
        .login-root input:-webkit-autofill {
          -webkit-box-shadow: 0 0 0 100px #0f0c1a inset !important;
          -webkit-text-fill-color: #f1f5f9 !important;
        }
        .login-submit:hover:not(:disabled) {
          transform: translateY(-2px) !important;
          box-shadow: 0 8px 30px rgba(124,58,237,0.6) !important;
        }
        .login-submit:active:not(:disabled) {
          transform: translateY(0px) !important;
        }
      `}</style>

      <div
        className="login-root"
        style={{
          minHeight: '100vh',
          background: '#06040f',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* ── Grid overlay ──────────────────────────────────────────────── */}
        <div
          aria-hidden
          style={{
            position: 'absolute', inset: 0, pointerEvents: 'none',
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.022) 1px, transparent 1px),' +
              'linear-gradient(90deg, rgba(255,255,255,0.022) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        {/* ── Ambient orbs ──────────────────────────────────────────────── */}
        <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <div style={{
            position: 'absolute', top: '5%', left: '8%',
            width: 560, height: 560,
            background: 'radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 70%)',
            animation: 'orb-drift 13s ease-in-out infinite',
          }} />
          <div style={{
            position: 'absolute', bottom: '8%', right: '6%',
            width: 440, height: 440,
            background: 'radial-gradient(circle, rgba(6,182,212,0.11) 0%, transparent 70%)',
            animation: 'orb-drift 18s ease-in-out infinite reverse',
          }} />
          <div style={{
            position: 'absolute', top: '50%', left: '38%',
            width: 320, height: 320,
            background: 'radial-gradient(circle, rgba(16,185,129,0.07) 0%, transparent 70%)',
          }} />
          {/* vignette */}
          <div style={{
            position: 'absolute', inset: 0,
            background: 'radial-gradient(ellipse 80% 55% at 50% 0%, transparent 40%, #06040f 100%)',
          }} />
        </div>

        {/* ── Login card ────────────────────────────────────────────────── */}
        <div style={{
          position: 'relative',
          zIndex: 10,
          width: 420,
          background: 'rgba(255,255,255,0.034)',
          border: '1px solid rgba(255,255,255,0.09)',
          backdropFilter: 'blur(28px)',
          WebkitBackdropFilter: 'blur(28px)',
          borderRadius: '22px',
          padding: '44px 40px',
          display: 'flex',
          flexDirection: 'column',
          gap: '28px',
          boxShadow: '0 0 0 1px rgba(255,255,255,0.055), 0 32px 80px rgba(0,0,0,0.55)',
          animation: 'card-in 0.55s cubic-bezier(0.22,1,0.36,1) both',
        }}>

          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 11,
              background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 17, color: '#fff',
              boxShadow: '0 0 20px rgba(124,58,237,0.55)',
              flexShrink: 0,
            }}>✦</div>
            <span style={{
              fontFamily: "'Outfit', 'Segoe UI', system-ui, sans-serif",
              fontWeight: 800, fontSize: 20,
              letterSpacing: '-0.025em', color: '#f8fafc',
            }}>
              Flow<span style={{ color: '#818cf8' }}>Chat</span>
            </span>
          </div>

          {/* Header */}
          <div style={{ borderBottom: '1px solid rgba(255,255,255,0.07)', paddingBottom: 26 }}>
            <h2 style={{
              fontFamily: "'Outfit', 'Segoe UI', system-ui, sans-serif",
              color: '#f8fafc', fontSize: '22px', fontWeight: 800,
              letterSpacing: '-0.022em', marginBottom: 7, lineHeight: 1.2,
            }}>
              Welcome back
            </h2>
            <p style={{ color: '#64748b', fontSize: '13.5px', lineHeight: 1.55 }}>
              Sign in to your FlowChat account to continue
            </p>
          </div>

          {/* Form */}
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
          >
            {/* Username */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <label style={{
                color: '#94a3b8', fontSize: '11.5px', fontWeight: 700,
                letterSpacing: '0.06em', textTransform: 'uppercase',
              }}>
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
                style={inputStyle('username')}
                onFocus={() => setFocusedField('username')}
                onBlur={() => setFocusedField(null)}
              />
            </div>

            {/* Password */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <label style={{
                color: '#94a3b8', fontSize: '11.5px', fontWeight: 700,
                letterSpacing: '0.06em', textTransform: 'uppercase',
              }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                style={inputStyle('password')}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
              />
            </div>

            {/* Error */}
            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.09)',
                border: '1px solid rgba(239,68,68,0.25)',
                borderRadius: '10px',
                padding: '11px 14px',
                display: 'flex', alignItems: 'center', gap: 9,
              }}>
                <span style={{ fontSize: 15, flexShrink: 0 }}>⚠️</span>
                <p style={{ color: '#f87171', fontSize: '13px', lineHeight: 1.45 }}>{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="login-submit"
              style={{
                background: loading
                  ? 'rgba(124,58,237,0.45)'
                  : 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                color: '#fff',
                border: 'none',
                borderRadius: '11px',
                padding: '13px',
                fontSize: '15px',
                fontWeight: 700,
                fontFamily: 'inherit',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease',
                marginTop: '6px',
                letterSpacing: '0.01em',
                boxShadow: loading ? 'none' : '0 4px 22px rgba(124,58,237,0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 9,
                width: '100%',
              }}
            >
              {loading ? (
                <>
                  <span style={{
                    width: 15, height: 15,
                    border: '2px solid rgba(255,255,255,0.25)',
                    borderTopColor: '#fff',
                    borderRadius: '50%',
                    display: 'inline-block',
                    animation: 'spin-ring 0.75s linear infinite',
                  }} />
                  Signing in…
                </>
              ) : (
                'Sign In  →'
              )}
            </button>
          </form>

          {/* Footer note */}
          <div style={{
            background: 'rgba(129,140,248,0.07)',
            border: '1px solid rgba(129,140,248,0.16)',
            borderRadius: '11px',
            padding: '12px 15px',
            display: 'flex', alignItems: 'flex-start', gap: 9,
          }}>
            <span style={{ color: '#818cf8', fontSize: 13, marginTop: 1, flexShrink: 0 }}>✦</span>
            <p style={{ color: '#64748b', fontSize: '12.5px', lineHeight: 1.65 }}>
              New user? Your account is created automatically on first login.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}