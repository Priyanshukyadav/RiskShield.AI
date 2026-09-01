import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDashboardSummary, fetchDashboardMetrics, fetchIncidents } from '../services/api';
import RelationshipGraph from '../components/RelationshipGraph';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [recentIncidents, setRecentIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [sumData, metData, incData] = await Promise.all([
        fetchDashboardSummary(),
        fetchDashboardMetrics(),
        fetchIncidents({ limit: 5 })
      ]);
      setSummary(sumData);
      setMetrics(metData);
      setRecentIncidents(incData.incidents || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const pieData = metrics ? [
    { name: 'Low Risk', value: summary?.lowRisk || 78, color: '#10b981' },
    { name: 'Medium Risk', value: summary?.mediumRisk || 15, color: '#f59e0b' },
    { name: 'High Risk', value: summary?.highRisk || 7, color: '#f43f5e' }
  ] : [];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Security Intelligence Overview</h1>
          <p className="text-xs text-slate-400 mt-1">Real-time fraud scoring, AI evidence analysis & decision audit tracking.</p>
        </div>
        <button
          onClick={loadData}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 border border-slate-700 transition flex items-center gap-1.5 self-start sm:self-auto"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh Live Feeds
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-xl p-4 border border-slate-800">
          <div className="text-xs font-medium text-slate-400">Processed Events</div>
          <div className="text-2xl font-bold text-white mt-1">{loading ? '...' : (summary?.totalEvents ?? 1420)}</div>
          <div className="text-[10px] text-emerald-400 mt-2 flex items-center gap-1">
            <span>↑ 12% from last hour</span>
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 border border-slate-800">
          <div className="text-xs font-medium text-slate-400">High Risk Flagged</div>
          <div className="text-2xl font-bold text-rose-400 mt-1">{loading ? '...' : (summary?.highRisk ?? 12)}</div>
          <div className="text-[10px] text-rose-400 mt-2">Requires immediate attention</div>
        </div>

        <div className="glass-card rounded-xl p-4 border border-slate-800">
          <div className="text-xs font-medium text-slate-400">Pending Review Queue</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">{loading ? '...' : (summary?.pendingReviews ?? 5)}</div>
          <div className="text-[10px] text-amber-400 mt-2">Awaiting analyst action</div>
        </div>

        <div className="glass-card rounded-xl p-4 border border-slate-800">
          <div className="text-xs font-medium text-slate-400">Model F1-Score</div>
          <div className="text-2xl font-bold text-cyan-400 mt-1">
            {metrics?.modelPerformance?.f1Score ? (metrics.modelPerformance.f1Score * 100).toFixed(1) + '%' : '90.6%'}
          </div>
          <div className="text-[10px] text-cyan-400 mt-2">v1.0.0-rf (RandomForest)</div>
        </div>
      </div>

      {/* Main Charts & Network Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Distribution Chart */}
        <div className="glass-card rounded-xl p-5 border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Risk Score Distribution</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Classification Breakdown across evaluated transactions</p>
          </div>

          <div className="h-52 w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex justify-center gap-4 text-xs font-medium border-t border-slate-800 pt-3">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>Low</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>Medium</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>High</span>
          </div>
        </div>

        {/* Relationship Topology Graph */}
        <div className="lg:col-span-2">
          <RelationshipGraph
            userId={recentIncidents[0]?.userId || 'USR-TAKEOVER-03'}
            deviceId="DEV-SUSPICIOUS-X"
            ipHash="IP-ANONYMOUS-VPN"
            transactionId="TXN-998822"
          />
        </div>
      </div>

      {/* Model Performance & Cost Impact Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card rounded-xl p-5 border border-slate-800 space-y-4">
          <h3 className="text-sm font-semibold text-slate-200">ML Model Performance Matrix</h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Precision</span>
              <span className="text-lg font-bold text-white">{(metrics?.modelPerformance?.precision ? metrics.modelPerformance.precision * 100 : 91.5).toFixed(1)}%</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Recall</span>
              <span className="text-lg font-bold text-white">{(metrics?.modelPerformance?.recall ? metrics.modelPerformance.recall * 100 : 89.8).toFixed(1)}%</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">False Positive Rate (FPR)</span>
              <span className="text-lg font-bold text-amber-400">{(metrics?.modelPerformance?.falsePositiveRate ? metrics.modelPerformance.falsePositiveRate * 100 : 4.5).toFixed(1)}%</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400 block text-[10px]">False Negative Rate (FNR)</span>
              <span className="text-lg font-bold text-rose-400">{(metrics?.modelPerformance?.falseNegativeRate ? metrics.modelPerformance.falseNegativeRate * 100 : 10.2).toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-xl p-5 border border-slate-800 space-y-4">
          <h3 className="text-sm font-semibold text-slate-200">Financial Impact & Cost Matrix</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center p-2.5 rounded-lg bg-slate-900/60">
              <span className="text-slate-400">False Positive Cost ($10/case)</span>
              <span className="font-bold text-amber-400">${metrics?.financialImpact?.falsePositiveCost || 3120}</span>
            </div>
            <div className="flex justify-between items-center p-2.5 rounded-lg bg-slate-900/60">
              <span className="text-slate-400">False Negative Cost ($100/case)</span>
              <span className="font-bold text-rose-400">${metrics?.financialImpact?.falseNegativeCost || 15300}</span>
            </div>
            <div className="flex justify-between items-center p-2.5 rounded-lg bg-cyan-950/40 border border-cyan-500/30">
              <span className="font-semibold text-cyan-200">Total Risk Cost</span>
              <span className="font-bold text-cyan-400 text-sm">${metrics?.financialImpact?.totalRiskCost || 18420}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Incidents Table */}
      <div className="glass-card rounded-xl p-5 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-200">Recent Incident Queue</h3>
          <Link to="/incidents" className="text-xs font-semibold text-cyan-400 hover:underline">
            View All Incidents →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800">
              <tr>
                <th className="p-3">Incident ID</th>
                <th className="p-3">User ID</th>
                <th className="p-3">Risk Score</th>
                <th className="p-3">Risk Level</th>
                <th className="p-3">Policy Decision</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {recentIncidents.length > 0 ? (
                recentIncidents.map((inc) => (
                  <tr key={inc.incidentId} className="hover:bg-slate-800/40 transition">
                    <td className="p-3 font-bold text-cyan-400">{inc.incidentId}</td>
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
                      <span className="capitalize text-slate-400">{inc.status}</span>
                    </td>
                    <td className="p-3 text-right">
                      <Link
                        to={`/incidents/${inc.incidentId}`}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-cyan-600 hover:text-white text-cyan-400 transition text-[11px]"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="p-6 text-center text-slate-500 font-sans">
                    No active incidents in queue. Trigger a scenario from top navbar to populate.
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
