// client/src/Chat.jsx
import React, { useState, useRef, useEffect } from 'react';

export default function Chat({ socket, messages }) {
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = () => {
    if (!input.trim() || !socket) return;
    socket.emit('chat-message', input.trim());
    setInput('');
  };

  return (
    <div style={{ background: '#161b22', borderLeft: '1px solid #21262d', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, color: '#8b949e', textTransform: 'uppercase', letterSpacing: 0.8, borderBottom: '1px solid #21262d' }}>Chat</div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.map((m, i) => (
          <div key={i}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#58a6ff' }}>{m.userId}</span>
              <span style={{ fontSize: 10, color: '#484f58' }}>{new Date(m.ts).toLocaleTimeString()}</span>
            </div>
            <div style={{ fontSize: 12, color: '#8b949e', marginTop: 2 }}>{m.text}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div style={{ display: 'flex', gap: 6, padding: '10px 12px', borderTop: '1px solid #21262d' }}>
        <input
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send()}
          placeholder="Message..."
          style={{ flex: 1, background: '#0d1117', border: '1px solid #21262d', borderRadius: 6, padding: '6px 10px', fontSize: 12, color: '#e6edf3', fontFamily: 'inherit', outline: 'none' }}
        />
        <button onClick={send} style={{ background: '#238636', border: 'none', color: 'white', padding: '6px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}>↑</button>
      </div>
    </div>
  );
}
