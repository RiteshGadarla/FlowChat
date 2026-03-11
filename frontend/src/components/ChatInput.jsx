import { useState, useRef, useCallback } from 'react';
import { useChat } from '../context/ChatContext';
import DatasetSelector from './DatasetSelector';
import { createSpeechRecognizer } from '../utils/speechToText';
import { stopSpeech } from '../utils/textToSpeech';
import { Send, Mic, MicOff } from 'lucide-react';

export default function ChatInput({ onSend }) {
  const { isLoading } = useChat();
  const [value, setValue] = useState('');
  const [listening, setListening] = useState(false);
  const recognizerRef = useRef(null);
  const textareaRef = useRef(null);

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleSend() {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    
    // Stop any AI speech when user sends a new message
    stopSpeech();
    
    onSend(trimmed);
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  }

  function handleInput(e) {
    setValue(e.target.value);
    // Auto-resize
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 180) + 'px';
  }

  function toggleMic() {
    if (listening) {
      recognizerRef.current?.stop();
      setListening(false);
      return;
    }

    const rec = createSpeechRecognizer(
      (transcript) => {
        setValue((prev) => prev ? prev + ' ' + transcript : transcript);
        setListening(false);
      },
      (err) => {
        console.warn('Speech error:', err);
        setListening(false);
      }
    );

    if (!rec) {
      alert('Speech recognition is not supported in your browser.');
      return;
    }

    recognizerRef.current = rec;
    rec.start();
    setListening(true);
  }

  const btnBase = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.15s',
    flexShrink: 0,
  };

  return (
    <div
      style={{
        padding: '12px 16px 16px',
        borderTop: '1px solid #1a1a1a',
        background: '#000',
      }}
    >
      {/* Input row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: '8px',
          background: '#0f0f0f',
          border: '1px solid #2a2a2a',
          borderRadius: '12px',
          padding: '10px 12px',
          transition: 'border-color 0.15s',
        }}
        onFocusCapture={(e) => (e.currentTarget.style.borderColor = '#3f3f46')}
        onBlurCapture={(e) => (e.currentTarget.style.borderColor = '#2a2a2a')}
      >
        {/* Dataset selector */}
        <div style={{ paddingBottom: '1px' }}>
          <DatasetSelector />
        </div>

        {/* Text area */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Ask anything about your data..."
          rows={1}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: '#e4e4e7',
            fontSize: '0.9rem',
            lineHeight: '1.5',
            resize: 'none',
            fontFamily: 'inherit',
            maxHeight: '180px',
            overflowY: 'auto',
          }}
        />

        {/* Mic button */}
        <button
          onClick={toggleMic}
          title={listening ? 'Stop recording' : 'Voice input'}
          style={{
            ...btnBase,
            background: listening ? '#1a1a1a' : 'transparent',
            color: listening ? '#f87171' : '#52525b',
          }}
          onMouseOver={(e) => !listening && (e.currentTarget.style.color = '#a1a1aa')}
          onMouseOut={(e) => !listening && (e.currentTarget.style.color = '#52525b')}
        >
          {listening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>

        {/* Send button */}
        <button
          onClick={handleSend}
          disabled={!value.trim() || isLoading}
          title="Send"
          style={{
            ...btnBase,
            background: value.trim() && !isLoading ? '#fff' : '#1a1a1a',
            color: value.trim() && !isLoading ? '#000' : '#3f3f46',
            cursor: value.trim() && !isLoading ? 'pointer' : 'not-allowed',
          }}
        >
          <Send size={15} />
        </button>
      </div>

      <p style={{ color: '#27272a', fontSize: '0.72rem', textAlign: 'center', marginTop: '8px' }}>
        Press Enter to send · Shift+Enter for new line
      </p>
    </div>
  );
}
