# RiskShield AI — Demo Scenarios & Playbook

## Predefined Demo Scenarios

### Scenario 1: Normal UPI Payment
- **Description**: Standard payment by established user on primary device.
- **Expected Outcome**: Risk Score < 40 (LOW), Policy Decision: `ALLOW`, Status: Auto-Allowed.

### Scenario 2: Credential Stuffing Attempt
- **Description**: Multiple failed login attempts followed by card transaction.
- **Expected Outcome**: Risk Score 45-65 (MEDIUM), Policy Decision: `ADDITIONAL_VERIFICATION`, Incident Created.

### Scenario 3: Account Takeover & Drain
- **Description**: Password reset, device change, high-value transfer attempt.
- **Expected Outcome**: Risk Score >= 75 (HIGH), Policy Decision: `MANUAL_REVIEW`, Incident Created with High Priority.

### Scenario 4: Impossible Travel Velocity
- **Description**: Rapid transactions from disparate geographic locations & shared IPs.
- **Expected Outcome**: Risk Score >= 70 (HIGH), Signals: `SHARED_IP_CLUSTER`, `HIGH_TRANSACTION_VELOCITY`.

### Scenario 5: New Account High-Value Burst
- **Description**: Account created 2 days ago executing high-value transfer.
- **Expected Outcome**: Risk Score 55-70 (MEDIUM/HIGH), Signals: `NEW_ACCOUNT_HIGH_VALUE`.

### Scenario 6: Card Testing Pattern
- **Description**: Sequential micro-transactions to test stolen card validity.
- **Expected Outcome**: Risk Score 50-65 (MEDIUM), Signals: `HIGH_TRANSACTION_VELOCITY`.

## Execution Guide
1. Launch Frontend Dashboard (`npm run dev` in `frontend/`).
2. Click **Demo Scenarios** in top navigation bar.
3. Select any of the 6 scenario cards.
4. Observe real-time pipeline execution, risk score, AI evidence generation, and incident creation.
