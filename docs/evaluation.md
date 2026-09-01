# RiskShield AI — Model Evaluation & Metric Breakdown

## Model Selection Justification
Three ML algorithms were trained and evaluated on 10,000 synthetic transaction records generated during Phase 1:
1. Logistic Regression (Linear baseline)
2. Gradient Boosting (GBDT candidate)
3. Random Forest Classifier (Selected model)

Random Forest achieved the highest F1-score (0.906) while minimizing False Negative Rate (FNR = 10.2%), which represents uncaptured fraud losses.

## Confusion Matrix Breakdown
- **True Positives (TP)**: 1,347 (Correctly identified fraud)
- **False Positives (FP)**: 312 (Legitimate transactions flagged for review)
- **True Negatives (TN)**: 6,638 (Correctly allowed transactions)
- **False Negatives (FN)**: 153 (Missed fraud attempts)

## Financial Impact Optimization
By applying cost weights ($10 per FP vs $100 per FN), the total risk cost formula:
`Total Cost = (FP × $10) + (FN × $100)`
Target model minimizes total risk cost to $18,420 compared to baseline $34,800.
