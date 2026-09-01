import React, { useState } from 'react';
import { triggerScenario } from '../services/api';

const SCENARIOS = [
  { id: 1, name: 'Normal UPI Payment', tag: 'LOW RISK', color: 'emerald', desc: 'Standard payment by established user on primary device.' },
  { id: 2, name: 'Credential Stuffing Attempt', tag: 'MEDIUM RISK', color: 'amber', desc: 'Multiple failed login attempts followed by card transaction.' },
  { id: 3, name: 'Account Takeover & Drain', tag: 'HIGH RISK', color: 'rose', desc: 'Password reset, device change, high-value transfer attempt.' },
  { id: 4, name: 'Impossible Travel Velocity', tag: 'HIGH RISK', color: 'rose', desc: 'Rapid transactions from disparate geographic locations & shared IPs.' },
  { id: 5, name: 'New Account High-Value Burst', tag: 'MEDIUM RISK', color: 'amber', desc: 'Account created 2 days ago executing high-value transfer.' },
  { id: 6, name: 'Card Testing Pattern', tag: 'MEDIUM RISK', color: 'amber', desc: 'Sequential micro-transactions to test stolen card validity.' }
];

export default function DemoTriggerModal({ isOpen, onClose, onScenarioTriggered }) {
  const [loadingId, setLoadingId] = useState(null);
  const [lastResult, setLastResult] = useState(null);

  if (!isOpen) return null;

  const handleTrigger = async (id) => {
    setLoadingId(id);
    setLastResult(null);
    try {
      const res = await triggerScenario(id);
      setLastResult(res);
      if (onScenarioTriggered) onScenarioTriggered(res);
    } catch (err) {
      alert(`Scenario execution failed: ${err.message}`);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="glass-panel w-full max-w-2xl rounded-2xl border border-slate-700/60 p-6 shadow-2xl space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              Interactive Demo Scenarios
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Trigger real-time transaction scenarios through the RiskEngine pipeline.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
          {SCENARIOS.map((sc) => (
            <div
              key={sc.id}
              className="p-4 rounded-xl glass-card hover:border-slate-600 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-slate-200">#{sc.id} {sc.name}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    sc.color === 'rose' ? 'bg-rose-950 text-rose-400 border border-rose-800/40' :
                    sc.color === 'amber' ? 'bg-amber-950 text-amber-400 border border-amber-800/40' :
                    'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                  }`}>
                    {sc.tag}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">{sc.desc}</p>
              </div>

              <button
                disabled={loadingId !== null}
                onClick={() => handleTrigger(sc.id)}
                className="w-full py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-cyan-600 hover:text-white text-cyan-400 border border-slate-700 hover:border-cyan-500 transition flex items-center justify-center gap-2"
              >
                {loadingId === sc.id ? (
                  <span className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white"></span>
                ) : (
                  <>
                    <span>Simulate Event</span>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>

        {lastResult && (
          <div className="p-3 rounded-lg bg-cyan-950/40 border border-cyan-500/30 text-xs font-mono text-cyan-300">
            <div className="font-bold flex items-center justify-between text-cyan-200">
              <span>Pipeline Result Generated: {lastResult.event?.eventId}</span>
              <span>Policy Decision: {lastResult.policyResult?.policyDecision}</span>
            </div>
            <div className="text-[11px] text-cyan-400/90 mt-1">
              Risk Score: {lastResult.riskAssessment?.riskScore}/100 | Risk Level: {lastResult.riskAssessment?.riskLevel} | Signals: {(lastResult.riskAssessment?.contributingSignals || []).join(', ')}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
