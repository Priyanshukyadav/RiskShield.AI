import React, { useEffect, useState } from 'react';
import { fetchAuditLogs } from '../services/api';

export default function AuditLogPage() {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAudit = async () => {
    try {
      const data = await fetchAuditLogs({ limit: 50 });
      setAuditLogs(data.auditLogs || []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, []);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-2xl font-bold text-white">Immutable Audit Trail</h1>
        <p className="text-xs text-slate-400 mt-1">Tamper-evident record of all automated risk scores and analyst reviews.</p>
      </div>

      <div className="glass-card rounded-xl p-5 border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-900/80 text-slate-400 uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-3">Audit ID</th>
                <th className="p-3">Event ID</th>
                <th className="p-3">Timestamp</th>
                <th className="p-3">Risk Score</th>
                <th className="p-3">Recommended</th>
                <th className="p-3">Final Action</th>
                <th className="p-3">Reviewer</th>
                <th className="p-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="8" className="p-6 text-center text-slate-400 font-sans">
                    Loading audit trail...
                  </td>
                </tr>
              ) : auditLogs.length > 0 ? (
                auditLogs.map((log) => (
                  <tr key={log.auditId} className="hover:bg-slate-800/40 transition">
                    <td className="p-3 font-bold text-cyan-400">{log.auditId}</td>
                    <td className="p-3 text-slate-400">{log.eventId}</td>
                    <td className="p-3 text-slate-400">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="p-3 font-bold text-white">{log.riskScore}/100</td>
                    <td className="p-3 text-amber-400">{log.recommendedAction}</td>
                    <td className="p-3 text-emerald-400 font-bold">{log.finalAction || log.recommendedAction}</td>
                    <td className="p-3 text-slate-300">{log.reviewer || 'SYSTEM'}</td>
                    <td className="p-3 text-slate-400 font-sans">{log.reviewReason || 'Automated policy evaluation'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-slate-500 font-sans">
                    No audit records registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
