import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchIncidents } from '../services/api';

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadIncidents = async () => {
    setLoading(true);
    try {
      const data = await fetchIncidents({
        status: statusFilter || undefined,
        riskLevel: riskFilter || undefined,
        limit: 50
      });
      setIncidents(data.incidents || []);
    } catch (err) {
      console.error('Failed to load incidents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIncidents();
  }, [statusFilter, riskFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Incident Review Queue</h1>
          <p className="text-xs text-slate-400 mt-1">Manage, inspect, and submit analyst decisions for flagged transactions.</p>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="glass-card rounded-xl p-4 border border-slate-800 flex flex-wrap items-center gap-4 text-xs">
        <div>
          <label className="block text-slate-400 mb-1 font-medium">Status Filter</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="escalated">Escalated</option>
            <option value="false_positive">False Positive</option>
          </select>
        </div>

        <div>
          <label className="block text-slate-400 mb-1 font-medium">Risk Level Filter</label>
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="">All Risk Levels</option>
            <option value="HIGH">High Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="glass-card rounded-xl p-5 border border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800">
              <tr>
                <th className="p-3">Incident ID</th>
                <th className="p-3">Event ID</th>
                <th className="p-3">User ID</th>
                <th className="p-3">Risk Score</th>
                <th className="p-3">Risk Level</th>
                <th className="p-3">Policy Decision</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {loading ? (
                <tr>
                  <td colSpan="8" className="p-6 text-center text-slate-400 font-sans">
                    Loading incident queue...
                  </td>
                </tr>
              ) : incidents.length > 0 ? (
                incidents.map((inc) => (
                  <tr key={inc.incidentId} className="hover:bg-slate-800/40 transition">
                    <td className="p-3 font-bold text-cyan-400">{inc.incidentId}</td>
                    <td className="p-3 text-slate-400">{inc.eventId}</td>
                    <td className="p-3 text-slate-300">{inc.userId}</td>
                    <td className="p-3 font-bold text-white">{inc.riskScore}/100</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        inc.riskLevel === 'HIGH' ? 'bg-rose-950 text-rose-400 border border-rose-800/40' :
                        inc.riskLevel === 'MEDIUM' ? 'bg-amber-950 text-amber-400 border border-amber-800/40' :
                        'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                      }`}>
                        {inc.riskLevel}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300">{inc.policyDecision}</td>
                    <td className="p-3">
                      <span className="capitalize text-slate-400 font-semibold">{inc.status}</span>
                    </td>
                    <td className="p-3 text-right">
                      <Link
                        to={`/incidents/${inc.incidentId}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 hover:text-white text-cyan-400 border border-slate-700 transition text-xs font-sans font-medium"
                      >
                        Inspect &amp; Review
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-slate-500 font-sans">
                    No incidents matching selected filters.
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
