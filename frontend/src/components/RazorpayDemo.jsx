import React, { useState, useEffect } from 'react';
import {
  fetchRazorpayConfig,
  createRazorpayOrder,
  simulateRazorpayWebhook,
  verifyRazorpayPayment
} from '../services/api';

const SCENARIOS = [
  {
    id: 'legitimate',
    name: 'Legitimate UPI Payment',
    icon: '⚡',
    badge: 'Low Risk',
    badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    description: 'Normal user payment of ₹2,499 via UPI in Bengaluru.',
    amount: 2499
  },
  {
    id: 'high_amount_anomaly',
    name: 'High-Amount Anomaly',
    icon: '💎',
    badge: 'Medium Risk',
    badgeColor: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    description: 'Unusual ₹199,999 transaction (78x standard user average).',
    amount: 199999
  },
  {
    id: 'high_velocity_fraud',
    name: 'High-Velocity Card Attack',
    icon: '🚀',
    badge: 'High Risk',
    badgeColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    description: '22 transactions in 24h via VPN/Proxy from emulator device.',
    amount: 4500
  },
  {
    id: 'shared_device_botnet',
    name: 'Shared Device Botnet',
    icon: '🤖',
    badge: 'Critical Anomaly',
    badgeColor: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    description: 'Payment from device fingerprint shared across 12 distinct accounts.',
    amount: 8990
  },
  {
    id: 'failed_payment_attack',
    name: 'Failed Payment Bruteforce',
    icon: '⚠️',
    badge: 'Failed Event',
    badgeColor: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
    description: 'Failed Razorpay payment after 8 consecutive failed logins.',
    amount: 15000
  }
];

export default function RazorpayDemo() {
  const [configInfo, setConfigInfo] = useState({ keyId: '', isLiveCredentials: false });
  const [loading, setLoading] = useState(false);
  const [activeScenario, setActiveScenario] = useState('legitimate');
  const [pipelineResult, setPipelineResult] = useState(null);
  const [checkoutAmount, setCheckoutAmount] = useState(4999);
  const [customUserId, setCustomUserId] = useState('USR-RZP-DEMO-101');
  const [activeTab, setActiveTab] = useState('simulator'); // 'simulator' | 'checkout'

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const data = await fetchRazorpayConfig();
      if (data) {
        setConfigInfo(data);
      }
    } catch (err) {
      console.warn('Unable to load Razorpay config:', err.message);
    }
  };

  // Load Razorpay checkout script dynamically
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Run authentic Razorpay Webhook Simulation
  const handleSimulateWebhook = async (scenarioId) => {
    setLoading(true);
    setActiveScenario(scenarioId);
    try {
      const data = await simulateRazorpayWebhook(scenarioId);
      setPipelineResult(data);
    } catch (err) {
      console.error('Error simulating Razorpay webhook:', err);
      alert('Simulation error: ' + (err.response?.data?.error?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  // Initiate Live Razorpay Checkout Modal
  const handleInitiateCheckout = async () => {
    setLoading(true);
    try {
      const orderRes = await createRazorpayOrder({
        amount: checkoutAmount,
        currency: 'INR',
        notes: { userId: customUserId, deviceId: 'DEV-FRONTEND-CHROME' }
      });

      const order = orderRes.order;
      const loaded = await loadRazorpayScript();

      if (loaded && window.Razorpay && !orderRes.isMock) {
        // Open official Razorpay Checkout SDK
        const options = {
          key: configInfo.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'RiskShield.AI Demo',
          description: 'Real-Time Payment Security Test',
          order_id: order.id,
          handler: async function (response) {
            handleVerifyPayment(response, order);
          },
          prefill: {
            name: 'Demo User',
            email: 'demo@riskshield.ai',
            contact: '9876543210'
          },
          theme: { color: '#6366f1' }
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        // Direct simulation verify if SDK not loaded or in mock mode
        await handleVerifyPayment(
          {
            razorpay_order_id: order.id,
            razorpay_payment_id: `pay_demo_${Date.now()}`,
            razorpay_signature: 'mock_sig_valid'
          },
          order
        );
      }
    } catch (err) {
      console.error('Checkout error:', err);
      alert('Checkout error: ' + (err.response?.data?.error?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPayment = async (paymentResponse, order) => {
    setLoading(true);
    try {
      const verifyRes = await verifyRazorpayPayment({
        ...paymentResponse,
        paymentDetails: {
          amount: checkoutAmount,
          userId: customUserId,
          deviceId: 'DEV-CHROME-WIN-01',
          location: 'Mumbai, IN',
          notes: {
            accountAgeDays: 14,
            velocityScore: checkoutAmount > 50000 ? 0.75 : 0.15,
            sharedDeviceCount: checkoutAmount > 50000 ? 3 : 1
          }
        }
      });
      setPipelineResult(verifyRes);
    } catch (err) {
      console.error('Verification error:', err);
      alert('Verification error: ' + (err.response?.data?.error?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const getDecisionBadge = (decision) => {
    switch (decision) {
      case 'ALLOW':
        return <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full font-semibold text-xs uppercase tracking-wider">ALLOW</span>;
      case 'REVIEW':
      case 'FLAG':
        return <span className="px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full font-semibold text-xs uppercase tracking-wider">REVIEW</span>;
      case 'BLOCK':
        return <span className="px-3 py-1 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-full font-semibold text-xs uppercase tracking-wider">BLOCK</span>;
      default:
        return <span className="px-3 py-1 bg-slate-700 text-slate-300 rounded-full font-semibold text-xs uppercase tracking-wider">{decision || 'UNKNOWN'}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-3">
              <span className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30 text-xl">💳</span>
              <h2 className="text-2xl font-bold text-white tracking-tight">Razorpay Real-Time Data Pipeline</h2>
            </div>
            <p className="text-slate-400 mt-1 text-sm max-w-2xl">
              Connect real Razorpay transactions and webhook events directly into RiskShield.AI's automated ML risk scoring, policy engine, and incident investigation pipeline.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${configInfo.isLiveCredentials ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/30'}`}>
              <span className={`w-2 h-2 rounded-full ${configInfo.isLiveCredentials ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
              {configInfo.isLiveCredentials ? 'Razorpay Live Credentials Active' : 'Webhook & API Simulator Mode'}
            </span>
          </div>
        </div>

        {/* Tab Toggle */}
        <div className="flex border-b border-slate-800 mt-6 gap-6">
          <button
            onClick={() => setActiveTab('simulator')}
            className={`pb-3 text-sm font-semibold transition-all relative ${activeTab === 'simulator' ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`}
          >
            ⚡ Webhook Scenario Pipeline
            {activeTab === 'simulator' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-full"></span>}
          </button>
          <button
            onClick={() => setActiveTab('checkout')}
            className={`pb-3 text-sm font-semibold transition-all relative ${activeTab === 'checkout' ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`}
          >
            🛒 Interactive Checkout Gateway
            {activeTab === 'checkout' && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500 rounded-full"></span>}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'simulator' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Preset Scenarios Panel */}
          <div className="lg:col-span-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-2">Select Razorpay Event Scenario</h3>
            {SCENARIOS.map((sc) => (
              <div
                key={sc.id}
                onClick={() => handleSimulateWebhook(sc.id)}
                className={`group p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                  activeScenario === sc.id
                    ? 'bg-indigo-950/40 border-indigo-500/50 shadow-lg shadow-indigo-500/10'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{sc.icon}</span>
                    <div>
                      <h4 className="text-white font-medium group-hover:text-indigo-300 transition-colors">{sc.name}</h4>
                      <p className="text-slate-400 text-xs mt-0.5 leading-relaxed">{sc.description}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border whitespace-nowrap ${sc.badgeColor}`}>
                    {sc.badge}
                  </span>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                  <span>Amount: <strong className="text-slate-200">₹{sc.amount.toLocaleString('en-IN')}</strong></span>
                  <span className="text-indigo-400 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                    Simulate Payload &rarr;
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Pipeline Execution Display */}
          <div className="lg:col-span-7 space-y-4">
            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-2">Real-Time Data Pipeline Result</h3>
            
            {loading ? (
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-12 text-center space-y-4">
                <div className="inline-block w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
                <p className="text-slate-300 font-medium">Processing Razorpay Webhook through RiskShield AI Pipeline...</p>
                <div className="text-xs text-slate-500 space-y-1">
                  <p>1. Ingesting Razorpay Webhook Payload & Verifying HMAC</p>
                  <p>2. Extracting Velocity & Device Risk Features</p>
                  <p>3. Executing ML Anomaly Detection Engine (FastAPI)</p>
                  <p>4. Evaluating Fraud Policy Rules</p>
                </div>
              </div>
            ) : pipelineResult ? (
              <div className="space-y-4">
                {/* Stage 1: Summary Bar */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                    <div>
                      <div className="text-xs text-slate-400 uppercase font-mono">Event ID</div>
                      <div className="text-white font-mono font-semibold text-sm">{pipelineResult.transformedEvent?.eventId || pipelineResult.event?.eventId}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400 uppercase font-mono">Policy Decision</div>
                      <div className="mt-1">{getDecisionBadge(pipelineResult.policyResult?.policyDecision)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400 uppercase font-mono">ML Risk Score</div>
                      <div className="text-xl font-bold text-white mt-0.5">
                        {((pipelineResult.riskAssessment?.riskScore || 0) * 100).toFixed(1)}
                        <span className="text-xs text-slate-400 font-normal"> / 100</span>
                      </div>
                    </div>
                  </div>

                  {/* Pipeline Stage Visualizer */}
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                      <div className="font-bold">1. Ingestion</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Verified HMAC</div>
                    </div>
                    <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                      <div className="font-bold">2. Features</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">17 Signals Extracted</div>
                    </div>
                    <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400">
                      <div className="font-bold">3. ML Model</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Isolation Forest + Rules</div>
                    </div>
                    <div className={`p-2 rounded-lg border font-bold ${pipelineResult.incident ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>
                      <div>4. AI Agent</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{pipelineResult.incident ? 'Incident Created' : 'No Incident'}</div>
                    </div>
                  </div>
                </div>

                {/* Risk Signals & Decision Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Extracted Signals */}
                  <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Extracted Risk Signals</h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">Amount:</span>
                        <span className="text-white font-medium">₹{pipelineResult.transformedEvent?.amount?.toLocaleString('en-IN')} {pipelineResult.transformedEvent?.currency}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">Payment Method:</span>
                        <span className="text-indigo-400 font-mono">{pipelineResult.transformedEvent?.paymentMethod}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">Velocity Score:</span>
                        <span className="text-white font-mono">{pipelineResult.transformedEvent?.velocityScore}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">Shared Devices / IPs:</span>
                        <span className="text-slate-200">{pipelineResult.transformedEvent?.sharedDeviceCount} / {pipelineResult.transformedEvent?.sharedIpCount}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-400">Matched Rule:</span>
                        <span className="text-amber-400 font-medium">{pipelineResult.policyResult?.matchedRule || 'DEFAULT_PASS'}</span>
                      </div>
                    </div>
                  </div>

                  {/* AI Case Investigation Summary */}
                  <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                    <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">AI Agent Risk Assessment</h4>
                    {pipelineResult.investigation ? (
                      <div className="space-y-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-indigo-950/40 border border-indigo-800/40 text-slate-300 leading-relaxed">
                          {pipelineResult.investigation.summary || pipelineResult.investigation.reasoning || 'Automated AI investigator flagged high-risk behavioral anomalies in payment payload.'}
                        </div>
                        {pipelineResult.incident && (
                          <div className="p-2 bg-rose-500/10 border border-rose-500/20 rounded text-rose-300 font-mono text-[11px]">
                            🚨 Incident ID: {pipelineResult.incident.incidentId}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-slate-400 text-xs">
                        ✅ Transaction cleared automated security policy with normal risk metrics. No incident file generated.
                      </div>
                    )}
                  </div>
                </div>

                {/* Raw Razorpay Payload Collapsible */}
                <details className="bg-slate-900/40 border border-slate-800 rounded-xl p-3 text-xs">
                  <summary className="cursor-pointer text-slate-400 hover:text-slate-200 font-mono">
                    View Transformed Event JSON
                  </summary>
                  <pre className="mt-3 p-3 bg-slate-950 rounded-lg text-emerald-400 font-mono text-[11px] overflow-x-auto border border-slate-800">
                    {JSON.stringify(pipelineResult.transformedEvent || pipelineResult.event, null, 2)}
                  </pre>
                </details>
              </div>
            ) : (
              <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-12 text-center text-slate-400 text-sm">
                Click any scenario on the left to fire a live Razorpay payment webhook through the pipeline.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Interactive Checkout Gateway Tab */
        <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white">Razorpay Standard Checkout Integration</h3>
            <p className="text-slate-400 text-xs mt-1">
              Simulate an end-user checkout session. Creating an order triggers Razorpay's modal (or test fallback), passing user metadata directly to RiskShield for instant risk decisioning.
            </p>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <label className="block text-slate-300 text-xs font-semibold mb-1">Transaction Amount (INR)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  value={checkoutAmount}
                  onChange={(e) => setCheckoutAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-8 pr-4 text-white focus:outline-none focus:border-indigo-500 font-mono"
                  placeholder="Enter amount in INR"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 text-xs font-semibold mb-1">User Identifier</label>
              <input
                type="text"
                value={customUserId}
                onChange={(e) => setCustomUserId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-4 text-white focus:outline-none focus:border-indigo-500 font-mono"
                placeholder="USR-RZP-CUSTOMER-01"
              />
            </div>

            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Gateway Provider:</span>
                <span className="text-indigo-400 font-medium">Razorpay Standard Checkout</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Security Pipeline:</span>
                <span className="text-emerald-400 font-medium">RiskShield AI Instant Intercept</span>
              </div>
            </div>

            <button
              onClick={handleInitiateCheckout}
              disabled={loading}
              className="w-full py-3.5 px-6 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold rounded-xl shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>Processing Order...</span>
              ) : (
                <>
                  <span>Pay ₹{checkoutAmount.toLocaleString('en-IN')} with Razorpay</span>
                  <span>&rarr;</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
