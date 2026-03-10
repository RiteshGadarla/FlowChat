import React, { useState } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import UserMenu from './UserMenu';
import DatasetModal from './DatasetModal';
import { MessageSquarePlus, Database, MessageSquare, Trash2 } from 'lucide-react';

export default function Sidebar() {
  const { chatHistory, currentChat, createChat, loadChat, deleteChat } = useChat();
  const { user } = useAuth();
  const [isDatasetModalOpen, setIsDatasetModalOpen] = useState(false);

  function handleNewChat() {
    createChat();
  }

  function handleAddDataset() {
    setIsDatasetModalOpen(true);
  }

  const sidebarStyle = {
    width: '260px',
    minWidth: '260px',
    height: '100%',
    background: '#0a0a0a',
    borderRight: '1px solid #1a1a1a',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  };

  return (
    <aside style={sidebarStyle}>
      {/* Logo */}
      <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid #1a1a1a' }}>
        <span style={{ color: '#fff', fontSize: '1.1rem', fontWeight: 700, letterSpacing: '-0.01em' }}>
          FlowChat
        </span>
      </div>

      {/* Actions */}
      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <button
          onClick={handleNewChat}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '9px 12px',
            background: '#1a1a1a',
            border: '1px solid #2a2a2a',
            borderRadius: '8px',
            color: '#fff',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontWeight: 500,
            transition: 'background 0.15s',
            width: '100%',
            textAlign: 'left',
          }}
          onMouseOver={(e) => (e.currentTarget.style.background = '#252525')}
          onMouseOut={(e) => (e.currentTarget.style.background = '#1a1a1a')}
        >
          <MessageSquarePlus size={16} color="#a1a1aa" />
          New Chat
        </button>

        <button
          onClick={handleAddDataset}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '9px 12px',
            background: 'transparent',
            border: '1px solid #1f1f1f',
            borderRadius: '8px',
            color: '#71717a',
            cursor: 'pointer',
            fontSize: '0.875rem',
            transition: 'all 0.15s',
            width: '100%',
            textAlign: 'left',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = '#111';
            e.currentTarget.style.color = '#a1a1aa';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = '#71717a';
          }}
        >
          <Database size={16} />
          Add Dataset
        </button>
      </div>

      {/* Chat History */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0 8px',
        }}
      >
        {chatHistory.length > 0 && (
          <p
            style={{
              color: '#3f3f46',
              fontSize: '0.7rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              padding: '8px 8px 4px',
            }}
          >
            Previous Chats
          </p>
        )}

        {chatHistory.map((chat) => {
          const isActive = currentChat?.id === chat.id;
          return (
            <div
              key={chat.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderRadius: '6px',
                background: isActive ? '#1a1a1a' : 'transparent',
                marginBottom: '2px',
              }}
            >
              <button
                onClick={() => loadChat(chat.id)}
                title={chat.title}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 8px',
                  background: 'transparent',
                  border: 'none',
                  color: isActive ? '#fff' : '#a1a1aa',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  textAlign: 'left',
                  overflow: 'hidden',
                  borderRadius: '6px',
                  transition: 'color 0.15s',
                }}
                onMouseOver={(e) => !isActive && (e.currentTarget.style.color = '#d4d4d8')}
                onMouseOut={(e) => !isActive && (e.currentTarget.style.color = '#a1a1aa')}
              >
                <MessageSquare size={14} style={{ flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {chat.title}
                </span>
              </button>

              <button
                onClick={(e) => { e.stopPropagation(); deleteChat(chat.id); }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#3f3f46',
                  cursor: 'pointer',
                  padding: '4px 6px',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  transition: 'color 0.15s',
                  flexShrink: 0,
                }}
                onMouseOver={(e) => (e.currentTarget.style.color = '#f87171')}
                onMouseOut={(e) => (e.currentTarget.style.color = '#3f3f46')}
                title="Delete chat"
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}

        {chatHistory.length === 0 && (
          <p style={{ color: '#3f3f46', fontSize: '0.8rem', padding: '12px 8px', textAlign: 'center' }}>
            No previous chats
          </p>
        )}
      </div>

      {/* User section */}
      <div style={{ padding: '12px', borderTop: '1px solid #1a1a1a' }}>
        <UserMenu username={user?.username || 'User'} />
      </div>

      <DatasetModal 
        isOpen={isDatasetModalOpen} 
        onClose={() => setIsDatasetModalOpen(false)} 
      />
    </aside>
  );
}
