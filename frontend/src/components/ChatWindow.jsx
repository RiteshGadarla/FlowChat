import { useEffect, useRef } from 'react';
import { useChat } from '../context/ChatContext';
import MessageBubble, { TypingIndicator } from './MessageBubble';
import { Bot } from 'lucide-react';

export default function ChatWindow() {
  const { currentChat, isLoading } = useChat();
  const bottomRef = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentChat?.messages, isLoading]);

  const messages = currentChat?.messages || [];

  return (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: '24px 20% 8px',
      }}
    >
      {messages.length === 0 && !isLoading ? (
        <div
          style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            color: '#3f3f46',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: '#0f0f0f',
              border: '1px solid #1f1f1f',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Bot size={24} color="#52525b" />
          </div>
          <p style={{ fontSize: '0.9rem', color: '#52525b' }}>
            How can I help you analyze your data today?
          </p>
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
  );
}
