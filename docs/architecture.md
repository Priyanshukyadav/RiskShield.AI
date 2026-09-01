# RiskShield AI — Architecture Documentation

## Executive Overview
RiskShield AI is a state-of-the-art fintech risk assessment and automated fraud security intelligence engine. It combines real-time feature extraction, Machine Learning (RandomForest), LLM AI investigation, deterministic policy enforcement, human analyst workflows, and immutable audit logging.

## Architectural Layers
```
┌─────────────────────────────────────────────────────────────┐
│                      FRONTEND DASHBOARD                     │
│            React + Vite + Tailwind + Recharts               │
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTP / REST APIs
┌──────────────────────────────▼──────────────────────────────┐
│                      BACKEND SERVICES                       │
│     Express Node.js API Server (Auth, Events, Incidents)     │
├──────────────┬──────────────────────────────┬───────────────┤
│ Feature Ext. │ ML Predict Client (Python)   │ AI Investigator│
│ Service      │ Fallback Rule Engine         │ LLM / Fallback│
└──────┬───────┴──────────────┬───────────────┴───────┬───────┘
       │                      │                       │
┌──────▼──────────────────────▼───────────────────────▼───────┐
│                     PERSISTENCE LAYER                       │
│       MongoDB Collections (Events, Risk, Incidents, Audit)  │
└─────────────────────────────────────────────────────────────┘
```

### Key Subsystems
1. **Event Ingestion Engine**: Accepts raw transaction events, validates inputs, and triggers pipeline processing.
2. **Feature Extractor**: Normalizes raw payloads into 13 mathematical feature signals (e.g. `amount_deviation`, `velocity_score`, `shared_device_count`).
3. **ML Scoring Service**: Python FastAPI service exposing `/predict` using a trained RandomForest classifier (0.906 F1-Score).
4. **AI Investigator**: Dual-provider AI reasoning engine (OpenAI GPT API + `DeterministicFallbackProvider`).
5. **Deterministic Policy Engine**: Strictly maps risk scores into `ALLOW`, `ADDITIONAL_VERIFICATION`, or `MANUAL_REVIEW`.
6. **Incident Management**: Auto-creates pending incident records for analyst step-up review.
7. **Tamper-Evident Audit Logging**: Maintains immutable records of all automated and manual decisions.
