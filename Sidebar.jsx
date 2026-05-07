// client/src/Sidebar.jsx
import React from 'react';

const COLORS = ['#58a6ff', '#bc8cff', '#ff7b72', '#3fb950', '#ffa657'];

export default function Sidebar({ peers }) {
  return (
    <div style={{ background: '#161b22', borderRight: '1px solid #21262d', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '10px 12px 4px', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, color: '#484f58', fontWeight: 600 }}>
        Active Peers ({peers.length})
      </div>
      {peers.map((peer, i) => (
        <div key={peer.userId} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '6px 12px' }}>
          <div style={{ width: 26, height: 26, borderRadius: '50%', background: `${COLORS[i % COLORS.length]}22`, color: COLORS[i % COLORS.length], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
            {peer.userId.slice(0, 2).toUpperCase()}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 12, color: '#e6edf3' }}>{peer.userId}</span>
            <span style={{ fontSize: 10, color: '#484f58' }}>{peer.role}</span>
          </div>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#3fb950', marginLeft: 'auto' }} />
        </div>
      ))}
    </div>
  );
}
