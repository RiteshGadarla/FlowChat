import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import ChatInput from '../components/ChatInput';
import { exportChatToPDF } from '../utils/pdfExport';
import { FileDown, Loader2 } from 'lucide-react';

export default function ChatPage() {
  const { isAuthenticated, loading } = useAuth();
  const { currentChat, createChat, sendMessage } = useChat();
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);

  // Redirect if unauthenticated
  useEffect(() => {
    if (!loading && !isAuthenticated) navigate('/login');
  }, [loading, isAuthenticated, navigate]);

  // Auto-create a new chat on first load if none
  useEffect(() => {
    if (!loading && isAuthenticated && !currentChat) {
      createChat();
    }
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

  if (loading) {
    return (
      <div
        style={{
          height: '100vh',
          background: '#000',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#3f3f46',
          fontSize: '0.9rem',
        }}
      >
        Loading...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#000', overflow: 'hidden' }}>
      {/* Sidebar */}
      <Sidebar />

      {/* Main chat area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Top bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 20px',
            borderBottom: '1px solid #1a1a1a',
            background: '#000',
          }}
        >
          <span style={{ color: '#a1a1aa', fontSize: '0.875rem', fontWeight: 500 }}>
            {currentChat?.title && currentChat.title !== 'New Chat'
              ? currentChat.title
              : 'FlowChat'}
          </span>

          <button
            onClick={handleExportPDF}
            disabled={exporting}
            title="Save conversation as PDF"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              background: 'transparent',
              border: '1px solid #2a2a2a',
              borderRadius: '8px',
              color: exporting ? '#52525b' : '#71717a',
              cursor: exporting ? 'not-allowed' : 'pointer',
              fontSize: '0.8rem',
              transition: 'all 0.15s',
              opacity: exporting ? 0.65 : 1,
            }}
            onMouseOver={(e) => {
              if (!exporting) {
                e.currentTarget.style.borderColor = '#3f3f46';
                e.currentTarget.style.color = '#a1a1aa';
              }
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.borderColor = '#2a2a2a';
              e.currentTarget.style.color = exporting ? '#52525b' : '#71717a';
            }}
          >
            {exporting ? (
              <>
                <Loader2
                  size={14}
                  style={{
                    animation: 'spin 1s linear infinite',
                  }}
                />
                Generating…
              </>
            ) : (
              <>
                <FileDown size={14} />
                Save as PDF
              </>
            )}
          </button>
        </div>

        {/* Messages */}
        <ChatWindow />

        {/* Input */}
        <ChatInput onSend={handleSend} />
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
