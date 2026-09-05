import React, { useState } from 'react';
import { triggerScenario } from '../services/api';
import RazorpayDemo from '../components/RazorpayDemo';

const SCENARIOS = [
  { id: 1, name: 'Normal UPI Payment', tag: 'LOW RISK', desc: 'Standard payment by established user on primary device.' },
  { id: 2, name: 'Credential Stuffing Attempt', tag: 'MEDIUM RISK', desc: 'Multiple failed login attempts followed by card transaction.' },
  { id: 3, name: 'Account Takeover & Drain', tag: 'HIGH RISK', desc: 'Password reset, device change, high-value transfer attempt.' },
  { id: 4, name: 'Impossible Travel Velocity', tag: 'HIGH RISK', desc: 'Rapid transactions from disparate geographic locations & shared IPs.' },
  { id: 5, name: 'New Account High-Value Burst', tag: 'MEDIUM RISK', desc: 'Account created 2 days ago executing high-value transfer.' },
  { id: 6, name: 'Card Testing Pattern', tag: 'MEDIUM RISK', desc: 'Sequential micro-transactions to test stolen card validity.' }
];

export default function SimulatorPage() {
  const [activeTab, setActiveTab] = useState('razorpay'); // 'razorpay' | 'standard'
  const [activeScenario, setActiveScenario] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleRun = async (sc) => {
    setActiveScenario(sc);
    setLoading(true);
    setResult(null);
    try {
      const res = await triggerScenario(sc.id);
      setResult(res);
    } catch (err) {
      alert(`Simulation failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Tab Selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-4 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Event Pipeline &amp; Gateway Simulator</h1>
          <p className="text-xs text-slate-400 mt-1">Simulate live payment gateway webhooks and transaction vectors through RiskShield.AI.</p>
        </div>

        <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1 text-xs">
          <button
            onClick={() => setActiveTab('razorpay')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              activeTab === 'razorpay'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            💳 Razorpay Gateway Pipeline
          </button>
          <button
            onClick={() => setActiveTab('standard')}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              activeTab === 'standard'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            🎯 Standard Scenarios (1-6)
          </button>
        </div>
      </div>

      {activeTab === 'razorpay' ? (
        <RazorpayDemo />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SCENARIOS.map((sc) => (
              <div key={sc.id} className="glass-card rounded-xl p-5 border border-slate-800 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold text-slate-200">Scenario #{sc.id}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                      {sc.tag}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-white">{sc.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{sc.desc}</p>
                </div>

                <button
                  disabled={loading}
                  onClick={() => handleRun(sc)}
                  className="w-full py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white shadow transition flex items-center justify-center gap-2"
                >
                  {loading && activeScenario?.id === sc.id ? (
                    <span>Simulating...</span>
                  ) : (
                    <span>Run Scenario Pipeline</span>
                  )}
                </button>
              </div>
            ))}
          </div>

          {result && (
            <div className="glass-card rounded-xl p-6 border border-cyan-500/40 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  Execution Result: {result.scenario?.name}
                </h3>
                <span className="text-xs font-mono text-cyan-400">{result.event?.eventId}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
                <div className="p-3 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Risk Score &amp; Level</span>
                  <span className="text-lg font-bold text-cyan-400">{result.riskAssessment?.riskScore}/100 ({result.riskAssessment?.riskLevel})</span>
                </div>
                <div className="p-3 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Deterministic Policy Decision</span>
                  <span className="text-lg font-bold text-emerald-400">{result.policyResult?.policyDecision}</span>
                </div>
                <div className="p-3 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Incident Auto-Created</span>
                  <span className="text-lg font-bold text-amber-400">{result.incident ? result.incident.incidentId : 'None (Auto-Allowed)'}</span>
                </div>
              </div>

              <div className="p-3 rounded bg-slate-900/60 border border-slate-800 text-xs font-mono text-slate-300">
                <span className="text-slate-400 block text-[10px] uppercase font-sans mb-1">AI Evidence Summary</span>
                <p>{result.investigation?.summary}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
