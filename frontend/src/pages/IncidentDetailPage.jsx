import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchIncidentById, submitIncidentReview } from '../services/api';
import RelationshipGraph from '../components/RelationshipGraph';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewReason, setReviewReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDetails = async () => {
    try {
      const data = await fetchIncidentById(id);
      setIncident(data);
    } catch (err) {
      console.error('Failed to load incident details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  const handleDecision = async (decision) => {
    if (!reviewReason.trim()) {
      alert('Please provide a mandatory review reason before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      await submitIncidentReview(id, decision, reviewReason);
      setReviewReason('');
      await loadDetails();
    } catch (err) {
      alert(`Review submission failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400">Loading incident detail investigation...</div>
    );
  }

  if (!incident) {
    return (
      <div className="p-12 text-center text-slate-400 space-y-4">
        <p>Incident not found or unavailable.</p>
        <Link to="/incidents" className="text-cyan-400 font-semibold hover:underline">
          ← Back to Incident Queue
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-3">
            <Link to="/incidents" className="text-xs text-slate-400 hover:text-white transition">
              ← Incident Queue
            </Link>
            <span className="text-slate-600">/</span>
            <span className="text-xs font-mono text-cyan-400">{incident.incidentId}</span>
          </div>
          <h1 className="text-2xl font-bold text-white mt-1">Investigation Detail View</h1>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-3 py-1 rounded-md text-xs font-bold ${
            incident.riskLevel === 'HIGH' ? 'bg-rose-950 text-rose-400 border border-rose-800' :
            incident.riskLevel === 'MEDIUM' ? 'bg-amber-950 text-amber-400 border border-amber-800' :
            'bg-emerald-950 text-emerald-400 border border-emerald-800'
          }`}>
            Risk: {incident.riskScore}/100 ({incident.riskLevel})
          </span>
          <span className="px-3 py-1 rounded-md text-xs font-bold bg-slate-800 text-slate-300 capitalize border border-slate-700">
            Status: {incident.status}
          </span>
        </div>
      </div>

      {/* 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col - Event & AI Reasoning */}
        <div className="lg:col-span-2 space-y-6">
          {/* Event Context Card */}
          <div className="glass-card rounded-xl p-5 border border-slate-800 space-y-4">
            <h3 className="text-sm font-semibold text-slate-200 border-b border-slate-800 pb-3">Raw Event Telemetry</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs font-mono">
              <div>
                <span className="text-slate-500 block text-[10px]">User ID</span>
                <span className="text-slate-200 font-bold">{incident.userId}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Event ID</span>
                <span className="text-slate-200">{incident.eventId}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Amount</span>
                <span className="text-cyan-400 font-bold">₹{incident.event?.amount || 0}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Failed Logins (24h)</span>
                <span className="text-rose-400 font-bold">{incident.event?.failedLogins24h || 0}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Device Changes (7d)</span>
                <span className="text-amber-400">{incident.event?.deviceChanges7d || 0}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Velocity Score</span>
                <span className="text-cyan-400">{incident.event?.velocityScore || 0}</span>
              </div>
            </div>
          </div>

          {/* AI Evidence & Reasoning Card */}
          <div className="glass-card rounded-xl p-5 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                AI Investigator Evidence Analysis
              </h3>
              <span className="text-[10px] font-mono text-slate-400 uppercase">Provider: {incident.investigation?.provider || 'Deterministic Fallback'}</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-mono">Summary</span>
                <p className="text-slate-200 mt-0.5 leading-relaxed">{incident.investigation?.summary || 'No summary recorded.'}</p>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-mono">Possible Scenario</span>
                <p className="text-amber-300 mt-0.5 leading-relaxed bg-amber-950/20 p-2.5 rounded border border-amber-800/30 font-medium">
                  {incident.investigation?.possibleScenario || 'Standard transaction pattern'}
                </p>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-mono">Technical Reasoning</span>
                <p className="text-slate-300 mt-0.5 leading-relaxed bg-slate-900/60 p-2.5 rounded border border-slate-800 font-mono text-[11px]">
                  {incident.investigation?.reasoning || 'Executed rule validation.'}
                </p>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-mono mb-1">Key Contributing Signals</span>
                <div className="flex flex-wrap gap-1.5">
                  {(incident.contributingSignals || []).map((sig, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800/40 text-[10px] font-mono">
                      {sig}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col - Topology & Analyst Actions */}
        <div className="space-y-6">
          <RelationshipGraph
            userId={incident.userId}
            deviceId={incident.event?.deviceId}
            ipHash={incident.event?.ipHash}
            transactionId={incident.event?.transactionId}
          />

          {/* Analyst Review Panel */}
          <div className="glass-card rounded-xl p-5 border border-slate-800 space-y-4">
            <h3 className="text-sm font-semibold text-slate-200 border-b border-slate-800 pb-3">Analyst Action Panel</h3>

            <div className="space-y-3">
              <textarea
                rows="3"
                value={reviewReason}
                onChange={(e) => setReviewReason(e.target.value)}
                placeholder="Enter mandatory audit reason for decision..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-sans"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={submitting}
                  onClick={() => handleDecision('approved')}
                  className="py-2 text-xs font-semibold rounded-lg bg-emerald-950 hover:bg-emerald-800 text-emerald-300 border border-emerald-700/50 transition"
                >
                  Approve (Allow)
                </button>
                <button
                  disabled={submitting}
                  onClick={() => handleDecision('rejected')}
                  className="py-2 text-xs font-semibold rounded-lg bg-rose-950 hover:bg-rose-800 text-rose-300 border border-rose-700/50 transition"
                >
                  Reject (Block)
                </button>
                <button
                  disabled={submitting}
                  onClick={() => handleDecision('escalated')}
                  className="py-2 text-xs font-semibold rounded-lg bg-amber-950 hover:bg-amber-800 text-amber-300 border border-amber-700/50 transition"
                >
                  Escalate
                </button>
                <button
                  disabled={submitting}
                  onClick={() => handleDecision('false_positive')}
                  className="py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 transition"
                >
                  False Positive
                </button>
              </div>
            </div>

            {/* Review History */}
            {incident.reviews && incident.reviews.length > 0 && (
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <span className="text-[10px] font-mono uppercase text-slate-400">Previous Reviews</span>
                {incident.reviews.map((rev, i) => (
                  <div key={i} className="p-2 rounded bg-slate-900/60 border border-slate-800 text-[11px] font-mono">
                    <span className="text-cyan-400 font-bold uppercase">{rev.decision}</span> by {rev.reviewer}
                    <p className="text-slate-400 font-sans mt-0.5">{rev.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
