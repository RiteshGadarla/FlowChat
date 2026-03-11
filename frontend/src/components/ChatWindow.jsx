import { useEffect, useRef } from 'react';
import { useChat } from '../context/ChatContext';
import MessageBubble, { TypingIndicator } from './MessageBubble';
import { Bot } from 'lucide-react';

// ── All logic identical to original ──────────────────────────────────────────
export default function ChatWindow() {
  const { currentChat, isLoading } = useChat();
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentChat?.messages, isLoading]);

  const messages = currentChat?.messages || [];

  return (
    <>
      <style>{`
        @keyframes cw-pulse {
          0%,100% { opacity: 0.4; transform: scale(1); }
          50%      { opacity: 1;   transform: scale(1.08); }
        }
        @keyframes cw-fadein {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes cw-orb {
          0%,100% { transform: translate(0,0); }
          50%     { transform: translate(20px, 14px); }
        }

        .cw-root {
          flex: 1;
          overflow-y: auto;
          padding: 32px 20% 16px;
          position: relative;
          font-family: 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;
        }
        .cw-root::-webkit-scrollbar       { width: 4px; }
        .cw-root::-webkit-scrollbar-track { background: transparent; }
        .cw-root::-webkit-scrollbar-thumb { background: rgba(124,58,237,0.3); border-radius: 4px; }
      `}</style>

      <div className="cw-root">

        {messages.length === 0 && !isLoading ? (
          /* ── Empty state ── */
          <div style={{
            height: '100%',
            minHeight: '60vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 20,
            animation: 'cw-fadein 0.6s ease both',
            position: 'relative',
          }}>
            {/* Background orb */}
            <div aria-hidden style={{
              position: 'absolute',
              width: 320, height: 320,
              background: 'radial-gradient(circle, rgba(124,58,237,0.08) 0%, transparent 70%)',
              animation: 'cw-orb 10s ease-in-out infinite',
              pointerEvents: 'none',
            }} />

            {/* Icon */}
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(124,58,237,0.2) 0%, rgba(79,70,229,0.1) 100%)',
              border: '1px solid rgba(129,140,248,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 32px rgba(124,58,237,0.2)',
              animation: 'cw-pulse 3s ease-in-out infinite',
              position: 'relative', zIndex: 1,
            }}>
              <Bot size={28} color="#818cf8" />
            </div>

            {/* Heading */}
            <div style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
              <p style={{
                fontFamily: "'Outfit','Segoe UI',system-ui,sans-serif",
                fontSize: '18px', fontWeight: 700,
                color: '#e2e8f0', marginBottom: 8,
                letterSpacing: '-0.01em',
              }}>
                How can I help you analyse your data today?
              </p>
              <p style={{ fontSize: '13px', color: '#334155', lineHeight: 1.6 }}>
                Ask a question, request a chart, or explore trends — in plain English.
              </p>
            </div>

            {/* Suggestion chips — purely decorative, no onClick needed */}
            <div style={{
              display: 'flex', gap: 8, flexWrap: 'wrap',
              justifyContent: 'center', maxWidth: 480,
              position: 'relative', zIndex: 1,
            }}>
              {[
                'Show revenue trends 📈',
                'Compare by region 🗺️',
                'Top performing campaigns ⚡',
                'Predict next quarter 🔮',
              ].map((s) => (
                <span key={s} style={{
                  padding: '6px 14px',
                  background: 'rgba(129,140,248,0.08)',
                  border: '1px solid rgba(129,140,248,0.18)',
                  borderRadius: 999,
                  fontSize: '12px', color: '#64748b',
                  fontWeight: 500,
                }}>
                  {s}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <MessageBubble key={i} message={msg} messageIndex={i} />
            ))}
            {isLoading && <TypingIndicator />}
            <div ref={bottomRef} />
          </>
        )}
      </div>
    </>
  );
}