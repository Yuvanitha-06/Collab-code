// client/src/Terminal.jsx
import React from 'react';

export default function Terminal({ output, onRun }) {
  return (
    <div style={{ gridColumn: '1/-1', background: '#0d1117', borderTop: '1px solid #21262d', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 16px', background: '#161b22', borderBottom: '1px solid #21262d', fontSize: 11, color: '#8b949e' }}>
        <span>Terminal</span>
        <span>Output</span>
        <button onClick={onRun} style={{ marginLeft: 'auto', background: '#238636', border: 'none', color: 'white', padding: '3px 14px', borderRadius: 6, cursor: 'pointer', fontSize: 11, fontWeight: 600 }}>▶ Run</button>
      </div>
      <div style={{ flex: 1, padding: '8px 16px', fontFamily: 'JetBrains Mono, monospace', fontSize: 12, overflowY: 'auto', color: '#8b949e' }}>
        {output ? <pre style={{ margin: 0 }}>{output}</pre> : <span style={{ color: '#3d444d' }}>$ awaiting execution...</span>}
      </div>
    </div>
  );
}
