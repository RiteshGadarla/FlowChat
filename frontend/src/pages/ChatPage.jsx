import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import ChatInput from '../components/ChatInput';
import { exportChatToPDF } from '../utils/pdfExport';
import { FileDown } from 'lucide-react';

export default function ChatPage() {
  const { isAuthenticated, loading } = useAuth();
  const { currentChat, createChat, sendMessage, selectedDataset } = useChat();
  const navigate = useNavigate();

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

  function handleExportPDF() {
    if (!currentChat || currentChat.messages.length === 0) {
      alert('No messages to export.');
      return;
    }
    exportChatToPDF(currentChat.title, currentChat.messages);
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ color: '#a1a1aa', fontSize: '0.875rem', fontWeight: 500 }}>
              {currentChat?.title && currentChat.title !== 'New Chat'
                ? currentChat.title
                : 'FlowChat'}
            </span>
            {selectedDataset && (
              <span style={{ color: '#52525b', fontSize: '0.8rem', padding: '2px 8px', background: '#1a1a1a', borderRadius: '12px' }}>
                Active Dataset: {selectedDataset}
              </span>
            )}
          </div>

          <button
            onClick={handleExportPDF}
            title="Save conversation as PDF"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              background: 'transparent',
              border: '1px solid #2a2a2a',
              borderRadius: '8px',
              color: '#71717a',
              cursor: 'pointer',
              fontSize: '0.8rem',
              transition: 'all 0.15s',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.borderColor = '#3f3f46';
              e.currentTarget.style.color = '#a1a1aa';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.borderColor = '#2a2a2a';
              e.currentTarget.style.color = '#71717a';
            }}
          >
            <FileDown size={14} />
            Save as PDF
          </button>
        </div>

        {/* Messages */}
        <ChatWindow />

        {/* Input */}
        <ChatInput onSend={handleSend} />
      </div>
    </div>
  );
}
