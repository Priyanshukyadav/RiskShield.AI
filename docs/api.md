# RiskShield AI — API Contracts & Specifications

## Base URL
`http://localhost:3000`

## Authentication
Protected routes require a Bearer token in the `Authorization` header:
`Authorization: Bearer <JWT_TOKEN>`

---

## Endpoint Reference

### 1. Auth Endpoints
- `POST /api/auth/register`: Register user (`email`, `password`, `role`).
- `POST /api/auth/login`: Authenticate user and receive JWT.

### 2. Events API
- `POST /api/events`: Ingest raw transaction event and execute risk pipeline.
- `GET /api/events`: Paginated list of processed events (`?page, limit, userId`).
- `GET /api/events/:id`: Retrieve single event and associated risk assessment.

### 3. Incidents API
- `GET /api/incidents`: Paginated list of flagged incidents (`?status, riskLevel, page, limit`).
- `GET /api/incidents/:id`: Full incident investigation details including raw event, AI evidence, and review history.
- `POST /api/incidents/:id/review`: Submit analyst review (`decision`: `approved` | `rejected` | `escalated` | `false_positive`, `reason`).

### 4. Dashboard & Metrics API
- `GET /api/dashboard/summary`: High-level counters (`totalEvents`, `lowRisk`, `mediumRisk`, `highRisk`, `pendingReviews`).
- `GET /api/dashboard/metrics`: ML model evaluation metrics, confusion matrix, financial cost impact.

### 5. Audit Trail API
- `GET /api/audit`: Paginated list of tamper-evident audit logs.

### 6. Event Simulator & Scenario API
- `POST /api/simulator/events`: Batch simulate N transactions.
- `POST /api/simulator/scenarios`: Trigger predefined demo scenarios (1 to 6).

### 7. System Health
- `GET /health`: Liveness probe.
- `GET /ready`: Readiness check verifying MongoDB and ML Service connectivity.
