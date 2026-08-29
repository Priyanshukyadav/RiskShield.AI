# RiskShield AI

**AI Risk & Security Intelligence Engine for Fintech**

> Working hackathon prototype evaluated on synthetic data.

---

## Overview

RiskShield AI is a fintech risk-management system that detects potentially fraudulent or abusive financial activity, explains why it is risky, and routes cases through controlled and auditable decisions.

The system combines:

1. Transaction signals
2. Behavioral signals
3. Relationship/network signals
4. Machine-learning risk detection
5. AI-powered investigation/explanation
6. Deterministic policy decisions
7. Human-in-the-loop review
8. Full auditability

## Architecture

```
Event Source → Event Ingestion → Feature Extraction
    → ML Risk Model → AI Investigator → Policy Engine
    → Incident Queue → Human Review → Audit Trail
```

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Frontend | React, Vite, JavaScript, Tailwind CSS, Recharts |
| Backend | Node.js, Express, JavaScript |
| Database | MongoDB |
| ML Service | Python, FastAPI, scikit-learn, pandas, NumPy |
| AI | Configurable LLM provider with deterministic fallback |

## Project Structure

```
riskshield-ai/
├── frontend/          # React + Vite dashboard
├── backend/           # Node.js + Express API
├── ml-service/        # Python + FastAPI ML pipeline
├── data/              # Datasets (raw, generated, evaluation)
├── scripts/           # Utility scripts
├── docs/              # Documentation
├── docker-compose.yml # Container orchestration
└── .env.example       # Environment variable template
```

## Quick Start

> Full installation, running, and testing instructions will be added as the project progresses.

```bash
# Install all dependencies
npm run install:all

# Start services (see individual service READMEs for details)
npm run dev:backend
npm run dev:frontend
npm run dev:ml
```

## Status

🚧 **Phase 1: Repository and Project Foundation** — Complete

---

*This README will be expanded with full documentation in Phase 12.*
