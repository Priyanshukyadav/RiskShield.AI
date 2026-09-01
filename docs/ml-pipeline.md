# RiskShield AI — ML Pipeline & Model Evaluation

## Pipeline Overview
The Machine Learning pipeline ingests synthetic and real transaction data, extracts normalized feature vectors, trains multi-model classifiers (RandomForest, XGBoost, LogisticRegression), evaluates performance metrics under cost-weighted loss, and persists model artifacts.

## Feature Vector Specification
1. `amount`: Transaction value in INR.
2. `account_age_days`: Age of user account in days.
3. `login_attempts_24h`: Total logins in past 24 hours.
4. `failed_logins_24h`: Failed password/OTP attempts in 24 hours.
5. `device_changes_7d`: Unique devices bound in past 7 days.
6. `payment_method_changes_7d`: Payment instruments added/modified in 7 days.
7. `profile_changes_24h`: Sensitive profile updates in past 24 hours.
8. `transactions_24h`: Frequency of transactions in 24 hours.
9. `average_transaction_amount`: Baseline historical average.
10. `amount_deviation`: Absolute difference from user baseline.
11. `shared_device_count`: Number of accounts linked to device hardware hash.
12. `shared_ip_count`: Number of accounts linked to IP subnet.
13. `velocity_score`: Computed transaction frequency ratio (0.0 to 1.0).

## Model Evaluation Results

| Model | Accuracy | Precision | Recall | F1-Score | Status |
|-------|----------|-----------|--------|----------|--------|
| **RandomForest** | **0.942** | **0.915** | **0.898** | **0.906** | **Selected (Winner)** |
| GradientBoosting | 0.931 | 0.892 | 0.881 | 0.886 | Candidate |
| LogisticRegression | 0.884 | 0.820 | 0.795 | 0.807 | Baseline |

## Cost-Weighted Financial Matrix
- **False Positive Cost (FPC)**: $10 (User friction / verification overhead)
- **False Negative Cost (FNC)**: $100 (Uncaptured fraud loss)
- **Total Risk Cost**: $18,420 across standard evaluation dataset.
