// client/src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Editor from './Editor';
import Sidebar from './Sidebar';
import Chat from './Chat';
import Terminal from './Terminal';

const SERVER = process.env.REACT_APP_SERVER_URL || 'http://localhost:4000';

export default function App() {
  const [socket, setSocket] = useState(null);
  const [peers, setPeers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [output, setOutput] = useState('');
  const [code, setCode] = useState('// Start coding...');
  const token = localStorage.getItem('collab-token');

  useEffect(() => {
    if (!token) return;
    const s = io(SERVER, { auth: { token }, transports: ['websocket'] });

    s.on('peers-list', setPeers);
    s.on('peer-joined', (peer) => setPeers(p => [...p, peer]));
    s.on('peer-left', ({ userId }) => setPeers(p => p.filter(peer => peer.userId !== userId)));
    s.on('chat-message', (msg) => setMessages(m => [...m, msg]));
    s.on('execution-result', (res) => setOutput(res.stdout || res.stderr));

    setSocket(s);
    return () => s.disconnect();
  }, [token]);

  const runCode = () => {
    if (socket) socket.emit('run-code', { code, language: 'javascript' });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr 260px', gridTemplateRows: '40px 1fr 160px', height: '100vh', background: '#0d1117', color: '#c9d1d9', fontFamily: 'JetBrains Mono, monospace' }}>
      <div style={{ gridColumn: '1/-1', background: '#161b22', borderBottom: '1px solid #21262d', display: 'flex', alignItems: 'center', padding: '0 16px', fontSize: 13, gap: 12 }}>
        <span style={{ color: '#58a6ff', fontWeight: 700 }}>collab.dev</span>
        <span style={{ color: '#484f58' }}>·</span>
        <span style={{ color: '#8b949e' }}>Room: my-project</span>
        <span style={{ marginLeft: 'auto', background: '#1a2e1a', color: '#3fb950', border: '1px solid #238636', borderRadius: 20, padding: '2px 12px', fontSize: 11 }}>● Live</span>
      </div>

      <Sidebar peers={peers} />
      <Editor socket={socket} code={code} setCode={setCode} />
      <Chat socket={socket} messages={messages} />
      <Terminal output={output} onRun={runCode} />
    </div>
  );
}
