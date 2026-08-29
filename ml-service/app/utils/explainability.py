import numpy as np
import pandas as pd

def explain_prediction(model, X_row, feature_names, train_summary=None):
    """
    Produces feature-level evidence for a single prediction.
    Works for Logistic Regression (using coefficients) and Tree-based models (using feature importances + feature deviations).
    
    train_summary: dict containing 'mean' and 'std' series for scaling/comparison.
    """
    # X_row should be a 1D numpy array or a Series or dict
    if isinstance(X_row, pd.Series):
        row_vals = X_row.values
    elif isinstance(X_row, dict):
        row_vals = np.array([X_row.get(name, 0.0) for name in feature_names])
    else:
        row_vals = np.array(X_row).flatten()
        
    explanations = []

    # Check if model has coef_ (Logistic Regression)
    if hasattr(model, 'coef_'):
        coefs = model.coef_[0]
        # Calculate raw contribution: value * coefficient
        # If we have training summary, standardizing gives better attribution
        if train_summary is not None:
            mean_vals = np.array([train_summary['mean'].get(name, 0.0) for name in feature_names])
            std_vals = np.array([train_summary['std'].get(name, 1.0) for name in feature_names])
            std_adjusted = np.where(std_vals == 0, 1.0, std_vals)
            standardized_val = (row_vals - mean_vals) / std_adjusted
            contributions = standardized_val * coefs
        else:
            contributions = row_vals * coefs
            
        for name, val, contrib in zip(feature_names, row_vals, contributions):
            if contrib > 0.01: # Only include positive risk drivers
                explanations.append({
                    'feature': name,
                    'value': float(val),
                    'contribution': float(contrib),
                    'reason': f"elevated {name} contributed to risk"
                })
                
    # Tree models (RandomForest, GradientBoosting)
    elif hasattr(model, 'feature_importances_'):
        importances = model.feature_importances_
        
        # Heuristic: contribution = importance * deviation from normal
        # We assume higher values increase risk for all features except account_age_days
        for name, val, imp in zip(feature_names, row_vals, importances):
            contrib = 0.0
            reason = ""
            
            if train_summary is not None:
                mean_val = train_summary['mean'].get(name, 0.0)
                std_val = train_summary['std'].get(name, 1.0)
                std_val = 1.0 if std_val == 0 else std_val
                
                # Older accounts decrease risk, younger accounts increase risk
                if name == 'account_age_days':
                    deviation = (mean_val - val) / std_val
                    if deviation > 0:
                        contrib = imp * deviation
                        reason = f"low account age ({int(val)} days) increases risk"
                else:
                    deviation = (val - mean_val) / std_val
                    if deviation > 0:
                        contrib = imp * deviation
                        reason = f"elevated {name} ({round(val, 2)}) increases risk"
            else:
                # Fallback if no summary exists: use raw value as heuristic (not ideal but works)
                if name == 'account_age_days':
                    if val < 30:
                        contrib = imp * (1 - val/30)
                        reason = "new account age"
                elif val > 0:
                    contrib = imp * val
                    reason = f"elevated {name}"
                    
            if contrib > 0.005:
                explanations.append({
                    'feature': name,
                    'value': float(val),
                    'contribution': float(contrib),
                    'reason': reason
                })
                
    # Sort explanations by contribution descending
    explanations = sorted(explanations, key=lambda x: x['contribution'], reverse=True)
    return explanations
