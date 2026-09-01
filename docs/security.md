# RiskShield AI — Security Architecture & Hardening

## Security Controls Overview

### 1. Authentication & Session Management
- Passwords hashed using `bcryptjs` with salt round factor 10.
- JSON Web Tokens (JWT) signed with configurable `JWT_SECRET` and expiration (`JWT_EXPIRES_IN`).
- Role-based Authorization (`analyst`, `admin`) enforced at middleware level.

### 2. Request Throttling & DDoS Protection
- `express-rate-limit` middleware applied globally across all API routes (100 requests per 15-minute window per IP in production).

### 3. Input Validation & Sanitization
- All incoming HTTP payloads strictly validated against Joi schemas.
- Rejection of unexpected, malformed, or out-of-range parameters (HTTP 400).

### 4. Database Security
- Parameterized Mongoose queries preventing NoSQL injection.
- Direct string interpolation avoided in database queries.

### 5. Webhook Signature Verification
- Razorpay payment webhooks verified using HMAC SHA256 timing-safe signatures (`crypto.timingSafeEqual`).

### 6. Audit Trail Immutability
- Audit records stored in `auditLogs` collection without expose of edit or delete endpoints.
