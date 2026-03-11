import React, { useState } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import UserMenu from './UserMenu';
import DatasetModal from './DatasetModal';
import { MessageSquarePlus, Database, MessageSquare, Trash2 } from 'lucide-react';

// ── All logic identical to original ──────────────────────────────────────────
export default function Sidebar() {
  const { chatHistory, currentChat, createChat, loadChat, deleteChat } = useChat();
  const { user } = useAuth();
  const [isDatasetModalOpen, setIsDatasetModalOpen] = useState(false);

  function handleNewChat() { createChat(); }
  function handleAddDataset() { setIsDatasetModalOpen(true); }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

        .sb-root { box-sizing: border-box; }
        .sb-root * { box-sizing: border-box; }

        /* Scrollbar */
        .sb-history::-webkit-scrollbar       { width: 4px; }
        .sb-history::-webkit-scrollbar-track { background: transparent; }
        .sb-history::-webkit-scrollbar-thumb { background: rgba(124,58,237,0.3); border-radius: 4px; }

        /* New Chat button */
        .sb-btn-new {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 13px; width: 100%; text-align: left;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 10px;
          color: #e2e8f0; cursor: pointer;
          font-size: 13.5px; font-weight: 600;
          font-family: 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;
          transition: all 0.2s ease;
        }
        .sb-btn-new:hover {
          background: rgba(129,140,248,0.12);
          border-color: rgba(129,140,248,0.35);
          color: #fff;
        }

        /* Add Dataset button */
        .sb-btn-dataset {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 13px; width: 100%; text-align: left;
          background: rgba(124,58,237,0.14);
          border: 1px solid rgba(124,58,237,0.3);
          border-radius: 10px;
          color: #c4b5fd; cursor: pointer;
          font-size: 13.5px; font-weight: 600;
          font-family: 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;
          transition: all 0.2s ease;
        }
        .sb-btn-dataset:hover {
          background: rgba(124,58,237,0.24);
          border-color: rgba(124,58,237,0.5);
          color: #fff;
          box-shadow: 0 0 18px rgba(124,58,237,0.2);
        }

        /* Chat history item */
        .sb-chat-item {
          display: flex; align-items: center; gap: 6px;
          border-radius: 9px; margin-bottom: 2px;
          transition: background 0.15s;
        }
        .sb-chat-item:hover { background: rgba(255,255,255,0.04); }
        .sb-chat-item.active { background: rgba(129,140,248,0.1); border: 1px solid rgba(129,140,248,0.2); }

        .sb-chat-btn {
          flex: 1; display: flex; align-items: center; gap: 8px;
          padding: 8px 10px; background: transparent; border: none;
          cursor: pointer; font-size: 13px; text-align: left;
          overflow: hidden; border-radius: 9px;
          font-family: 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;
          transition: color 0.15s;
        }

        .sb-delete-btn {
          background: none; border: none;
          color: transparent; cursor: pointer;
          padding: 5px 6px; border-radius: 6px;
          display: flex; align-items: center;
          transition: all 0.15s; flex-shrink: 0;
        }
        .sb-chat-item:hover .sb-delete-btn { color: #475569; }
        .sb-delete-btn:hover { color: #f87171 !important; background: rgba(239,68,68,0.1); }
      `}</style>

      <aside
        className="sb-root"
        style={{
          width: '260px',
          minWidth: '260px',
          height: '100%',
          background: 'rgba(6,4,15,0.95)',
          borderRight: '1px solid rgba(255,255,255,0.07)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
          zIndex: 99998,
          fontFamily: "'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif",
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        {/* Subtle left-side purple glow */}
        <div aria-hidden style={{
          position: 'absolute', top: '20%', left: '-40px',
          width: 180, height: 300,
          background: 'radial-gradient(circle, rgba(124,58,237,0.12) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        {/* ── Logo ── */}
        <div style={{
          padding: '18px 16px 14px',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex', alignItems: 'center', gap: 9,
          flexShrink: 0,
        }}>
          <div style={{
            width: 30, height: 30, borderRadius: 9,
            background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, color: '#fff',
            boxShadow: '0 0 14px rgba(124,58,237,0.5)',
            flexShrink: 0,
          }}>✦</div>
          <span style={{
            fontFamily: "'Outfit','Segoe UI',system-ui,sans-serif",
            fontWeight: 800, fontSize: 17,
            letterSpacing: '-0.025em', color: '#f8fafc',
          }}>
            Flow<span style={{ color: '#818cf8' }}>Chat</span>
          </span>
        </div>

        {/* ── Action buttons ── */}
        <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '7px', flexShrink: 0 }}>
          <button className="sb-btn-new" onClick={handleNewChat}>
            <MessageSquarePlus size={15} style={{ flexShrink: 0, opacity: 0.8 }} />
            New Chat
          </button>
          <button className="sb-btn-dataset" onClick={handleAddDataset}>
            <Database size={15} style={{ flexShrink: 0 }} />
            Add Dataset
          </button>
        </div>

        {/* ── Chat history ── */}
        <div className="sb-history" style={{ flex: 1, overflowY: 'auto', padding: '0 8px' }}>
          {chatHistory.length > 0 && (
            <p style={{
              color: '#334155', fontSize: '10.5px', fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '0.08em',
              padding: '8px 8px 6px',
            }}>
              Previous Chats
            </p>
          )}

          {chatHistory.map((chat) => {
            const isActive = currentChat?.id === chat.id;
            return (
              <div key={chat.id} className={`sb-chat-item${isActive ? ' active' : ''}`}>
                <button
                  onClick={() => loadChat(chat.id)}
                  title={chat.title}
                  className="sb-chat-btn"
                  style={{ color: isActive ? '#e2e8f0' : '#64748b' }}
                  onMouseOver={(e) => { if (!isActive) e.currentTarget.style.color = '#94a3b8'; }}
                  onMouseOut={(e) => { if (!isActive) e.currentTarget.style.color = '#64748b'; }}
                >
                  <MessageSquare size={13} style={{ flexShrink: 0, opacity: 0.7 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {chat.title}
                  </span>
                </button>

                <button
                  className="sb-delete-btn"
                  onClick={(e) => { e.stopPropagation(); deleteChat(chat.id); }}
                  title="Delete chat"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}

          {chatHistory.length === 0 && (
            <p style={{ color: '#1e293b', fontSize: '12.5px', padding: '16px 8px', textAlign: 'center' }}>
              No previous chats
            </p>
          )}
        </div>

        {/* ── User section ── */}
        <div style={{
          padding: '12px',
          borderTop: '1px solid rgba(255,255,255,0.07)',
          flexShrink: 0,
        }}>
          <UserMenu username={user?.username || 'User'} />
        </div>

        <DatasetModal
          isOpen={isDatasetModalOpen}
          onClose={() => setIsDatasetModalOpen(false)}
        />
      </aside>
    </>
  );
}