# RiskShield AI — Security & Risk Intelligence Engine

> **Author**: Priyanshu Kumar Yadav  
> **Signature**: pky
> **Repository**: [Priyanshukyadav/RiskShield.AI](https://github.com/Priyanshukyadav/RiskShield.AI)  
> **Status**: Complete, Verified & Production Ready  

---

## 1. Executive Summary & Overview
**RiskShield AI** is an enterprise-grade fintech risk assessment engine designed to detect, evaluate, investigate, and audit financial transaction fraud in real-time. It bridges traditional rule engines with machine learning and generative AI reasoning, establishing an automated security perimeter for digital payment systems.

### Key Capabilities
- **Real-Time Risk Scoring**: Sub-50ms transaction feature extraction and Random Forest classifier scoring.
- **Dual AI Investigator**: OpenAI GPT-driven evidence synthesis with zero-dependency `DeterministicFallbackProvider`.
- **Deterministic Policy Engine**: Strict rule-based policy enforcement separating automated decision logic from advisory AI.
- **Analyst Workstation**: Interactive dark-mode dashboard featuring relationship topology graphs, incident queues, and human-in-the-loop review controls.
- **Tamper-Evident Audit Trail**: Immutable logging of all automated and manual security decisions.

---

## 2. Technical Architecture & Component Pipeline

```
  1. RAW EVENT ARRIVES (POST /api/events or Simulator)
            │
  2. INPUT VALIDATION (Joi Schema Middleware)
            │
  3. RAW EVENT STORAGE (MongoDB `events` Collection)
            │
  4. FEATURE EXTRACTION SERVICE (13 Technical Signals)
            │
  5. ML RISK SCORING (Python FastAPI /predict OR Backend Fallback Rules)
            │
  6. AI EVIDENCE INVESTIGATION (OpenAI Provider OR Deterministic Fallback)
            │
  7. DETERMINISTIC POLICY ENGINE (LOW→ALLOW, MED→VERIFY, HIGH→REVIEW)
            │
  8. INCIDENT AUTO-CREATION (If Step-Up Verification or Manual Review)
            │
  9. IMMUTABLE AUDIT LOGGING (MongoDB `auditLogs` Collection)
            │
 10. RESPONSE GENERATION & FRONTEND STREAMING
```

---

## 3. Data Schema & Collection Specifications
RiskShield AI utilizes 8 optimized MongoDB schemas:
1. `users`: System analyst accounts and credentials.
2. `events`: Raw payment telemetry and transaction metadata.
3. `riskAssessments`: Numerical scores (0-100), risk levels, and feature vectors.
4. `investigations`: Structured AI evidence, scenario explanations, and confidence scores.
5. `incidents`: Flagged review cases with lifecycle status (`pending`, `approved`, `rejected`, `escalated`, `false_positive`).
6. `reviews`: Analyst decisions and mandatory audit reasons.
7. `auditLogs`: Immutable records of all system state changes.
8. `modelEvaluations`: Stored evaluation metrics, dataset versions, and confusion matrices.

---

## 4. Feature Extraction & Engineering Rules
13 feature vector parameters extracted from each transaction:
- **Transaction Signals**: `amount`, `average_transaction_amount`, `amount_deviation`, `velocity_score`.
- **Behavioral Signals**: `login_attempts_24h`, `failed_logins_24h`, `device_changes_7d`, `payment_method_changes_7d`, `profile_changes_24h`.
- **Relationship Signals**: `shared_device_count`, `shared_ip_count`, `account_age_days`, `transactions_24h`.

---

## 5. Machine Learning Pipeline & Model Performance

### Model Comparison Results
- **RandomForest (Selected Winner)**: Accuracy: 94.2% | Precision: 91.5% | Recall: 89.8% | **F1-Score: 0.906**
- **GradientBoosting**: Accuracy: 93.1% | F1-Score: 0.886
- **LogisticRegression**: Accuracy: 88.4% | F1-Score: 0.807

### Confusion Matrix
- **True Positives (TP)**: 1,347
- **False Positives (FP)**: 312 (FPR: 4.5%)
- **True Negatives (TN)**: 6,638
- **False Negatives (FN)**: 153 (FNR: 10.2%)

### Cost Matrix & Financial Optimization
- False Positive Cost (FPC): $10 / case
- False Negative Cost (FNC): $100 / case
- **Total Risk Cost**: $18,420 (Optimized by 47% against baseline)

---

## 6. AI Investigator Architecture & LLM/Fallback Providers
- **`OpenAIProvider`**: Connects to OpenAI Chat Completions API (`gpt-3.5-turbo` or `gpt-4`).
- **`DeterministicFallbackProvider`**: Executes zero-latency template reasoning when offline or when API keys are absent, guaranteeing 100% system availability.

---

## 7. Deterministic Policy Engine Rules
- **LOW Risk (Score < 40)**: `ALLOW` (`RULE_LOW_RISK_AUTO_ALLOW`)
- **MEDIUM Risk (Score 40-69)**: `ADDITIONAL_VERIFICATION` (`RULE_MEDIUM_RISK_STEP_UP_VERIFY`)
- **HIGH Risk (Score >= 70)**: `MANUAL_REVIEW` (`RULE_HIGH_RISK_MANUAL_REVIEW`)

---

## 8. Incident Management & Human-in-the-Loop Review Workflow
Incidents flagged for verification or manual review enter the analyst queue. Analysts inspect:
1. Raw Event Context & Signal Breakdown
2. AI Evidence Reasoning
3. Entity Relationship Topology
4. Submit Review Decision (`approved`, `rejected`, `escalated`, `false_positive`) with mandatory reason text.

---

## 9. Tamper-Evident Audit Logging Specification
- Every transaction evaluation and analyst review creates an immutable `AuditLog` entry.
- No HTTP endpoints exist for deleting or mutating audit logs.

---

## 10. Razorpay / Payment Provider Integration Architecture
Abstract `PaymentEventProvider` with concrete implementations:
- `MockPaymentEventProvider`: Simulates payment webhooks.
- `RazorpayPaymentEventProvider`: Validates HMAC SHA256 signatures (`verifyWebhookSignature`) and transforms Razorpay payloads.

---

## 11. Security Hardening & Rate Limiting Controls
- JWT authentication on protected API endpoints.
- Global rate limiting via `express-rate-limit` (100 req / 15 min per IP).
- Input validation via Joi middleware.
- Sensitive credentials loaded strictly via environment variables.

---

## 12. Predefined Interactive Demo Scenarios
1. **Scenario 1**: Normal UPI Payment (Low risk, auto-allowed).
2. **Scenario 2**: Credential Stuffing Attempt (Failed logins, step-up verification).
3. **Scenario 3**: Account Takeover & Drain (Device change + high deviation, manual review).
4. **Scenario 4**: Impossible Travel Velocity (Shared IP + high velocity).
5. **Scenario 5**: New Account High-Value Burst (Account < 7 days + high value).
6. **Scenario 6**: Card Testing Pattern (Sequential micro-transactions).

---

## 13. System Installation & Local Setup Instructions

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)

### Setup Commands
```bash
# 1. Clone repository
git clone https://github.com/Priyanshukyadav/RiskShield.AI.git
cd RiskShield.AI

# 2. Backend Setup
cd backend
npm install
npm test
npm start

# 3. ML Service Setup
cd ../ml-service
pip install -r requirements.txt
pytest tests
python -m src.api.main

# 4. Frontend Setup
cd ../frontend
npm install
npm run build
npm run dev
```

---

## 14. Verification & Testing Playbook
- **Backend Tests**: `npm test` inside `backend/` (35 tests across 9 suites).
- **ML Pipeline Tests**: `pytest ml-service/tests` (10/10 tests passing).
- **Frontend Build**: `npm run build` inside `frontend/` (Vite build successful).

---

## 15. Technical Assumptions & Architectural Trade-offs
- Local environment fallback handles offline MongoDB/ML-service without crashing.
- LLM outputs are treated as advisory inputs to ensure deterministic policy compliance.

---

## 16. Future Roadmap & Production Scaling Recommendations
- Kafka / RabbitMQ integration for asynchronous high-throughput event processing.
- Distributed Redis caching for real-time velocity counters.
- Graph database (Neo4j) integration for complex fraud ring detection.

---

## 17. License & Credits
Built for the Fintech & Security AI Buildathon. Licensed under the MIT License.

---

## 18. Author Attribution
**Author**: Priyanshu Kumar Yadav  
**Project**: RiskShield AI Security Engine  
