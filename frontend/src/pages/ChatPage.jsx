import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import ChatInput from '../components/ChatInput';
import { exportChatToPDF } from '../utils/pdfExport';
import { FileDown, Loader2 } from 'lucide-react';

// ── All logic identical to original ──────────────────────────────────────────
export default function ChatPage() {
  const { isAuthenticated, loading } = useAuth();
  const { currentChat, createChat, sendMessage } = useChat();
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!loading && !isAuthenticated) navigate('/login');
  }, [loading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!loading && isAuthenticated && !currentChat) createChat();
  }, [loading, isAuthenticated, currentChat, createChat]);

  async function handleSend(query) {
    const chat = currentChat || createChat();
    await sendMessage(query, chat);
  }

  async function handleExportPDF() {
    if (!currentChat || currentChat.messages.length === 0) {
      alert('No messages to export.');
      return;
    }
    setExporting(true);
    try {
      await exportChatToPDF(currentChat.title, currentChat.messages);
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setExporting(false);
    }
  }

  // ── Loading screen ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
          @keyframes cp-spin { to { transform: rotate(360deg); } }
          @keyframes cp-orb  { 0%,100%{transform:translate(0,0)} 50%{transform:translate(24px,16px)} }
        `}</style>
        <div style={{
          height: '100vh', background: '#06040f',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexDirection: 'column', gap: 16,
          fontFamily: "'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif",
          position: 'relative', overflow: 'hidden',
        }}>
          <div aria-hidden style={{ position: 'absolute', top: '20%', left: '20%', width: 400, height: 400, background: 'radial-gradient(circle,rgba(124,58,237,0.14) 0%,transparent 70%)', animation: 'cp-orb 12s ease-in-out infinite', pointerEvents: 'none' }} />
          <div aria-hidden style={{ position: 'absolute', bottom: '20%', right: '20%', width: 320, height: 320, background: 'radial-gradient(circle,rgba(6,182,212,0.08) 0%,transparent 70%)', animation: 'cp-orb 17s ease-in-out infinite reverse', pointerEvents: 'none' }} />
          <div style={{ width: 40, height: 40, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.05)', borderTopColor: '#7c3aed', animation: 'cp-spin 0.85s linear infinite' }} />
          <span style={{ color: '#475569', fontSize: 13, fontWeight: 500 }}>Loading FlowChat…</span>
        </div>
      </>
    );
  }

  // ── Main layout ────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        @keyframes cp-spin { to { transform: rotate(360deg); } }
        @keyframes cp-orb  { 0%,100%{transform:translate(0,0)} 50%{transform:translate(24px,16px)} }

        .cp-pdf {
          display: flex; align-items: center; gap: 7px;
          padding: 8px 15px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 10px;
          color: #475569; cursor: pointer;
          font-size: 13px; font-weight: 600;
          font-family: 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;
          transition: all 0.2s ease;
          backdrop-filter: blur(8px);
        }
        .cp-pdf:hover:not(:disabled) {
          background: rgba(129,140,248,0.1);
          border-color: rgba(129,140,248,0.35);
          color: #a5b4fc;
          transform: translateY(-1px);
          box-shadow: 0 4px 16px rgba(124,58,237,0.2);
        }
        .cp-pdf:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>

      <div style={{
        display: 'flex', height: '100vh',
        background: '#06040f', overflow: 'hidden',
        fontFamily: "'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif",
        position: 'relative',
      }}>

        {/* Ambient orbs */}
        <div aria-hidden style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,0.018) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.018) 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
          <div style={{ position: 'absolute', top: '8%', left: '10%', width: 500, height: 500, background: 'radial-gradient(circle,rgba(124,58,237,0.1) 0%,transparent 70%)', animation: 'cp-orb 14s ease-in-out infinite' }} />
          <div style={{ position: 'absolute', bottom: '10%', right: '8%', width: 400, height: 400, background: 'radial-gradient(circle,rgba(6,182,212,0.07) 0%,transparent 70%)', animation: 'cp-orb 19s ease-in-out infinite reverse' }} />
        </div>

        {/* Sidebar */}
        <div style={{ position: 'relative', zIndex: 10, flexShrink: 0 }}>
          <Sidebar />
        </div>

        {/* Main */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative', zIndex: 10 }}>

          {/* Top bar */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0 24px', height: 60,
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            background: 'rgba(6,4,15,0.85)',
            backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
            flexShrink: 0,
          }}>
            {/* Left */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 8,
                  background: 'linear-gradient(135deg,#7c3aed,#4f46e5)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, color: '#fff',
                  boxShadow: '0 0 14px rgba(124,58,237,0.5)', flexShrink: 0,
                }}>✦</div>
                <span style={{
                  fontFamily: "'Outfit','Segoe UI',system-ui,sans-serif",
                  fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em', color: '#f8fafc',
                }}>
                  Flow<span style={{ color: '#818cf8' }}>Chat</span>
                </span>
              </div>
              <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.09)' }} />
              <span style={{
                color: '#475569', fontSize: '13px', fontWeight: 500,
                maxWidth: 340, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>
                {currentChat?.title && currentChat.title !== 'New Chat'
                  ? currentChat.title
                  : 'New Conversation'}
              </span>
            </div>

            {/* PDF button — same onClick, same disabled logic */}
            <button
              onClick={handleExportPDF}
              disabled={exporting}
              title="Save conversation as PDF"
              className="cp-pdf"
            >
              {exporting ? (
                <>
                  <Loader2 size={13} style={{ animation: 'cp-spin 1s linear infinite', flexShrink: 0 }} />
                  Generating…
                </>
              ) : (
                <>
                  <FileDown size={13} style={{ flexShrink: 0 }} />
                  Save as PDF
                </>
              )}
            </button>
          </div>

          {/* Chat window */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
            <ChatWindow />
          </div>

          {/* Chat input */}
          <div style={{
            borderTop: '1px solid rgba(255,255,255,0.07)',
            background: 'rgba(6,4,15,0.75)',
            backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
          }}>
            <ChatInput onSend={handleSend} />
          </div>
        </div>
      </div>
    </>
  );
}