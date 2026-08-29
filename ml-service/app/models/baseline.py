import numpy as np

class BaselineDetector:
    """
    Simple deterministic baseline rule-based detector.
    Does not require training, uses heuristic security rules.
    """
    def __init__(self):
        pass

    def predict(self, df):
        """
        Predicts 1 (fraud) if any of the heuristic security rules are triggered, else 0.
        """
        predictions = np.zeros(len(df), dtype=int)
        
        # Rule 1: High failed logins on a new/changed device (suspicious ATO)
        rule1 = (df['failed_logins_24h'] >= 4) & (df['device_changes_7d'] >= 1)
        
        # Rule 2: Extremely high transaction velocity
        rule2 = (df['velocity_score'] >= 0.80) | (df['transactions_24h'] >= 10)
        
        # Rule 3: Extreme amount deviation on changed device
        rule3 = (df['amount_deviation'] >= 4.0) & (df['device_changes_7d'] >= 1)
        
        # Rule 4: Device/IP harvesting (suspicious shared resources)
        rule4 = (df['shared_device_count'] >= 3) & (df['shared_ip_count'] >= 4)
        
        # Rule 5: Profile changes followed by transaction deviation
        rule5 = (df['profile_changes_24h'] >= 2) & (df['amount_deviation'] >= 2.0)
        
        # Combine rules
        combined_rules = rule1 | rule2 | rule3 | rule4 | rule5
        predictions[combined_rules] = 1
        
        return predictions

    def predict_proba(self, df):
        """
        Returns simple pseudo-probabilities (e.g. 0.95 for triggered rules, 0.05 otherwise).
        """
        preds = self.predict(df)
        probas = np.where(preds == 1, 0.95, 0.05)
        # return shape (N, 2) to match sklearn api
        return np.column_stack([1 - probas, probas])
