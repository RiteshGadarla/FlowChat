import { useState, useRef } from 'react';
import { useChat } from '../context/ChatContext';
import DatasetSelector from './DatasetSelector';
import { createSpeechRecognizer } from '../utils/speechToText';
import { stopSpeech } from '../utils/textToSpeech';
import { Send, Mic, MicOff } from 'lucide-react';

// ── All logic identical to original ──────────────────────────────────────────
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
    stopSpeech();
    onSend(trimmed);
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  }

  function handleInput(e) {
    setValue(e.target.value);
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

  const canSend = value.trim() && !isLoading;

  return (
    <>
      <style>{`
        @keyframes ci-mic-pulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.4); }
          50%      { box-shadow: 0 0 0 6px rgba(239,68,68,0); }
        }

        .ci-wrap {
          padding: 12px 20px 14px;
          font-family: 'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;
        }

        .ci-box {
          display: flex; align-items: flex-end; gap: 10px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 14px;
          padding: 10px 12px;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .ci-box:focus-within {
          border-color: rgba(129,140,248,0.5);
          box-shadow: 0 0 0 3px rgba(129,140,248,0.1);
        }

        .ci-textarea {
          flex: 1;
          background: transparent; border: none; outline: none;
          color: #e2e8f0; font-size: 14px; line-height: 1.55;
          resize: none; font-family: inherit;
          max-height: 180px; overflow-y: auto;
        }
        .ci-textarea::placeholder { color: #334155; }
        .ci-textarea::-webkit-scrollbar       { width: 3px; }
        .ci-textarea::-webkit-scrollbar-thumb { background: rgba(124,58,237,0.3); border-radius: 3px; }

        /* Mic button */
        .ci-mic {
          display: flex; align-items: center; justify-content: center;
          width: 34px; height: 34px; border-radius: 8px;
          border: none; cursor: pointer; flex-shrink: 0;
          transition: all 0.2s ease;
        }
        .ci-mic.idle {
          background: transparent;
          color: #334155;
        }
        .ci-mic.idle:hover { background: rgba(255,255,255,0.06); color: #64748b; }
        .ci-mic.active {
          background: rgba(239,68,68,0.15);
          color: #f87171;
          animation: ci-mic-pulse 1.5s ease-in-out infinite;
        }

        /* Send button */
        .ci-send {
          display: flex; align-items: center; justify-content: center;
          width: 34px; height: 34px; border-radius: 9px;
          border: none; flex-shrink: 0;
          transition: all 0.2s ease;
        }
        .ci-send.ready {
          background: linear-gradient(135deg, #7c3aed, #4f46e5);
          color: #fff; cursor: pointer;
          box-shadow: 0 4px 14px rgba(124,58,237,0.45);
        }
        .ci-send.ready:hover {
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(124,58,237,0.6);
        }
        .ci-send.ready:active { transform: translateY(0); }
        .ci-send.disabled {
          background: rgba(255,255,255,0.04);
          color: #1e293b; cursor: not-allowed;
        }
      `}</style>

      <div className="ci-wrap">

        {/* ── Input row ── */}
        <div className="ci-box">

          {/* Dataset selector — untouched */}
          <div style={{ paddingBottom: '1px', flexShrink: 0 }}>
            <DatasetSelector />
          </div>

          {/* Textarea — untouched */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about your data..."
            rows={1}
            className="ci-textarea"
          />

          {/* Mic button — same onClick */}
          <button
            onClick={toggleMic}
            title={listening ? 'Stop recording' : 'Voice input'}
            className={`ci-mic ${listening ? 'active' : 'idle'}`}
          >
            {listening ? <MicOff size={15} /> : <Mic size={15} />}
          </button>

          {/* Send button — same onClick */}
          <button
            onClick={handleSend}
            disabled={!canSend}
            title="Send"
            className={`ci-send ${canSend ? 'ready' : 'disabled'}`}
          >
            <Send size={14} />
          </button>
        </div>

        {/* Hint */}
        <p style={{
          color: '#1e293b', fontSize: '11.5px',
          textAlign: 'center', marginTop: 8, fontWeight: 400,
        }}>
          Press Enter to send · Shift+Enter for new line
        </p>

      </div>
    </>
  );
}