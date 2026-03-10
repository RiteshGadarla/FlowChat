import ChartRenderer from './ChartRenderer';

import ErrorBoundary from './ErrorBoundary';

export default function MessageBubble({ message, messageIndex }) {
  const isUser = message.role === 'user';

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
      <span
        style={{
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
        {isUser ? 'You' : 'FlowChat'} · {message.timestamp}
      </span>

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
          {message.content}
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
