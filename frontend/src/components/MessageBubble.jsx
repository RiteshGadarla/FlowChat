import { useState } from 'react';
import ChartRenderer from './ChartRenderer';
import ErrorBoundary from './ErrorBoundary';
import { Volume2, Pause, Play, Square } from 'lucide-react';
import { speakText, pauseSpeech, resumeSpeech, stopSpeech } from '../utils/textToSpeech';

export default function MessageBubble({ message, messageIndex }) {
  const isUser = message.role === 'user';
  const [speechState, setSpeechState] = useState('idle'); // 'idle', 'playing', 'paused'

  const handleSpeechToggle = () => {
    if (speechState === 'playing') {
      pauseSpeech();
      setSpeechState('paused');
    } else if (speechState === 'paused') {
      resumeSpeech();
      setSpeechState('playing');
    } else {
      speakText(message.content, {
        onStart: () => setSpeechState('playing'),
        onEnd: () => setSpeechState('idle'),
        onError: () => setSpeechState('idle'),
        onPause: () => setSpeechState('paused'),
        onResume: () => setSpeechState('playing'),
      });
    }
  };

  const handleSpeechStop = () => {
    stopSpeech();
    setSpeechState('idle');
  };

  return (
    <div
      className="animate-fade-in"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isUser ? 'flex-end' : 'flex-start',
        marginBottom: '16px',
        width: '100%',
      }}
    >
      {/* Role label */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          color: '#3f3f46',
          fontSize: '0.72rem',
          fontWeight: 500,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          marginBottom: '4px',
          paddingLeft: isUser ? 0 : '4px',
          paddingRight: isUser ? '4px' : 0,
        }}
      >
        <span>{isUser ? 'You' : 'FlowChat'} · {message.timestamp}</span>
        {!isUser && (
          <div style={{ display: 'flex', gap: '2px' }}>
            <button
              onClick={handleSpeechToggle}
              title={speechState === 'playing' ? "Pause AI voice" : speechState === 'paused' ? "Resume AI voice" : "Read aloud"}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#52525b',
                cursor: 'pointer',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                borderRadius: '4px',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = '#a1a1aa')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#52525b')}
            >
              {speechState === 'playing' ? <Pause size={14} /> : speechState === 'paused' ? <Play size={14} /> : <Volume2 size={14} />}
            </button>
            {speechState !== 'idle' && (
              <button
                onClick={handleSpeechStop}
                title="Stop AI voice"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#52525b',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  borderRadius: '4px',
                }}
                onMouseOver={(e) => (e.currentTarget.style.color = '#f87171')}
                onMouseOut={(e) => (e.currentTarget.style.color = '#52525b')}
              >
                <Square size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bubble */}
      <div
        style={{
          maxWidth: isUser ? '72%' : '100%',
          padding: '12px 16px',
          borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
          background: isUser ? '#1c1c1c' : '#0f0f0f',
          border: '1px solid #1f1f1f',
          color: '#e4e4e7',
          fontSize: '0.9rem',
          lineHeight: '1.65',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        <div style={{ marginBottom: message.charts && message.charts.length > 0 ? '16px' : '0' }}>
          {message.content ? message.content.split(/(\*\*.*?\*\*)/g).map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={i} style={{ fontWeight: 700, color: '#ffffff' }}>{part.slice(2, -2)}</strong>;
            }
            return <span key={i}>{part}</span>;
          }) : null}
        </div>

        {/* Render charts if any */}
        {message.charts && message.charts.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '16px' }}>
            {message.charts.map((chartConfig, i) => (
              <div key={`chart-${i}`} style={{ width: '100%' }}>
                <ErrorBoundary>
                  <ChartRenderer
                    config={chartConfig}
                    chartId={`chart-${messageIndex}-${i}`}
                  />
                </ErrorBoundary>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '16px' }}>
      <div
        style={{
          padding: '12px 16px',
          borderRadius: '16px 16px 16px 4px',
          background: '#0f0f0f',
          border: '1px solid #1f1f1f',
          display: 'flex',
          gap: '5px',
          alignItems: 'center',
        }}
      >
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}
