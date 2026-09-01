import React from 'react';

export default function RelationshipGraph({ userId, deviceId, ipHash, transactionId }) {
  const nodes = [
    { id: 'user', label: userId || 'USR-001', type: 'user', color: '#06b6d4' },
    { id: 'device', label: deviceId || 'DEV-001', type: 'device', color: '#a855f7' },
    { id: 'ip', label: ipHash || 'IP-001', type: 'ip', color: '#f43f5e' },
    { id: 'txn', label: transactionId || 'TXN-001', type: 'txn', color: '#10b981' }
  ];

  return (
    <div className="glass-card rounded-xl p-5 border border-slate-800">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
          </svg>
          Entity Relationship Graph
        </h3>
        <span className="text-[11px] text-slate-400 font-mono">Cluster Topology</span>
      </div>

      <div className="relative h-64 w-full bg-slate-950/80 rounded-lg border border-slate-800/80 overflow-hidden flex items-center justify-center">
        <svg className="w-full h-full text-slate-700" viewBox="0 0 400 240">
          {/* Lines */}
          <line x1="200" y1="120" x2="100" y2="60" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="200" y1="120" x2="300" y2="60" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="200" y1="120" x2="200" y2="180" stroke="#334155" strokeWidth="2" />

          {/* User Center Node */}
          <g transform="translate(200, 120)">
            <circle r="22" fill="#06b6d4" fillOpacity="0.2" stroke="#06b6d4" strokeWidth="2" />
            <circle r="6" fill="#06b6d4" />
            <text y="36" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="sans-serif" fontWeight="bold">
              User ({nodes[0].label.substring(0, 12)})
            </text>
          </g>

          {/* Device Node */}
          <g transform="translate(100, 60)">
            <circle r="18" fill="#a855f7" fillOpacity="0.2" stroke="#a855f7" strokeWidth="2" />
            <circle r="5" fill="#a855f7" />
            <text y="-26" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="sans-serif">
              Device ({nodes[1].label.substring(0, 10)})
            </text>
          </g>

          {/* IP Node */}
          <g transform="translate(300, 60)">
            <circle r="18" fill="#f43f5e" fillOpacity="0.2" stroke="#f43f5e" strokeWidth="2" />
            <circle r="5" fill="#f43f5e" />
            <text y="-26" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="sans-serif">
              IP ({nodes[2].label.substring(0, 10)})
            </text>
          </g>

          {/* Txn Node */}
          <g transform="translate(200, 180)">
            <circle r="18" fill="#10b981" fillOpacity="0.2" stroke="#10b981" strokeWidth="2" />
            <circle r="5" fill="#10b981" />
            <text y="30" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="sans-serif">
              Transaction ({nodes[3].label.substring(0, 10)})
            </text>
          </g>
        </svg>

        <div className="absolute bottom-2 left-3 flex gap-3 text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-500"></span>User</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500"></span>Device</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500"></span>IP Cluster</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>Event</span>
        </div>
      </div>
    </div>
  );
}
