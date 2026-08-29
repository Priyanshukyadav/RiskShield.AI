import os
import tempfile
import numpy as np
import pandas as pd
import pytest

from app.data.generator import generate_synthetic_data, split_and_save_data
from app.features.pipeline import preprocess_data, FEATURE_COLS
from app.models.baseline import BaselineDetector
from app.evaluation.metrics import compute_metrics
from app.evaluation.cost_model import calculate_financial_cost
from app.utils.explainability import explain_prediction

def test_dataset_generation():
    """Test generating dataset matches requirements."""
    df = generate_synthetic_data(num_samples=1000, seed=42)
    assert len(df) == 1000
    assert 'label' in df.columns
    assert 'event_id' in df.columns
    # Check that fraud rate is positive but reasonable
    fraud_rate = df['label'].mean()
    assert 0.01 < fraud_rate < 0.10

def test_schema_validation():
    """Verify all required columns are present and data types are correct."""
    df = generate_synthetic_data(num_samples=10, seed=42)
    required_cols = [
        'event_id', 'user_id', 'transaction_id', 'timestamp', 'amount',
        'currency', 'payment_method', 'transaction_status', 'account_age_days',
        'device_id', 'ip_hash', 'location', 'login_attempts_24h', 'failed_logins_24h',
        'device_changes_7d', 'payment_method_changes_7d', 'profile_changes_24h',
        'transactions_24h', 'average_transaction_amount', 'amount_deviation',
        'shared_device_count', 'shared_ip_count', 'velocity_score', 'label'
    ]
    for col in required_cols:
        assert col in df.columns
        
    assert df['amount'].dtype in [np.float64, np.int64, float, int]
    assert df['label'].dtype in [np.int64, np.int32, int]

def test_reproducibility():
    """Verify that generating with the same seed produces identical datasets."""
    df1 = generate_synthetic_data(num_samples=500, seed=42)
    df2 = generate_synthetic_data(num_samples=500, seed=42)
    pd.testing.assert_frame_equal(df1, df2)

def test_train_val_test_split():
    """Verify 70/15/15 train/val/test splitting and stratification."""
    df = generate_synthetic_data(num_samples=1000, seed=42)
    
    with tempfile.TemporaryDirectory() as tmpdir:
        train, val, test = split_and_save_data(df, tmpdir, seed=42)
        
        # Check lengths
        assert len(train) == 700
        assert len(val) == 150
        assert len(test) == 150
        
        # Check stratification (fraud rates should be close)
        train_fr = train['label'].mean()
        val_fr = val['label'].mean()
        test_fr = test['label'].mean()
        
        # Ratios should be close to global fraud rate
        global_fr = df['label'].mean()
        assert abs(train_fr - global_fr) < 0.02
        assert abs(val_fr - global_fr) < 0.02
        assert abs(test_fr - global_fr) < 0.02

def test_no_test_leakage():
    """Verify train, val, and test sets are fully disjoint by event_id."""
    df = generate_synthetic_data(num_samples=1000, seed=42)
    with tempfile.TemporaryDirectory() as tmpdir:
        train, val, test = split_and_save_data(df, tmpdir, seed=42)
        
        train_ids = set(train['event_id'])
        val_ids = set(val['event_id'])
        test_ids = set(test['event_id'])
        
        assert train_ids.isdisjoint(val_ids)
        assert train_ids.isdisjoint(test_ids)
        assert val_ids.isdisjoint(test_ids)

def test_feature_extraction():
    """Verify raw data preprocessing produces the correct shape and feature columns."""
    df = generate_synthetic_data(num_samples=10, seed=42)
    X, y = preprocess_data(df, is_training=True)
    
    assert X.shape[0] == 10
    assert X.shape[1] == len(FEATURE_COLS)
    assert list(X.columns) == FEATURE_COLS
    assert len(y) == 10

def test_baseline_detector():
    """Verify that baseline detector correctly labels obvious fraud rules."""
    baseline = BaselineDetector()
    
    # Create manual test data triggering rules
    # 1. Normal
    normal_row = {
        'failed_logins_24h': 0, 'device_changes_7d': 0, 'velocity_score': 0.1,
        'transactions_24h': 1, 'amount_deviation': 1.0, 'shared_device_count': 1,
        'shared_ip_count': 1, 'profile_changes_24h': 0
    }
    # 2. Fraud: high failed logins on a new device
    fraud_row = {
        'failed_logins_24h': 5, 'device_changes_7d': 1, 'velocity_score': 0.1,
        'transactions_24h': 1, 'amount_deviation': 1.0, 'shared_device_count': 1,
        'shared_ip_count': 1, 'profile_changes_24h': 0
    }
    
    df = pd.DataFrame([normal_row, fraud_row])
    preds = baseline.predict(df)
    
    assert preds[0] == 0
    assert preds[1] == 1

def test_financial_cost_calculation():
    """Verify correct cost evaluation math."""
    costs = calculate_financial_cost(fp=10, fn=2, false_positive_cost=10.0, false_negative_cost=500.0)
    # 10 * 10 + 2 * 500 = 100 + 1000 = 1100
    assert costs['false_positive_cost'] == 100.0
    assert costs['false_negative_cost'] == 1000.0
    assert costs['total_cost'] == 1100.0

def test_model_evaluation():
    """Verify compute_metrics function returns dictionary with all expected keys and rates."""
    y_true = np.array([0, 0, 0, 0, 1, 1, 1, 1, 1, 1]) # 4 normal, 6 fraud
    y_pred = np.array([0, 0, 0, 1, 0, 0, 1, 1, 1, 1]) # FP=1, FN=2, TP=4, TN=3
    
    metrics = compute_metrics(y_true, y_pred, false_positive_cost=10.0, false_negative_cost=500.0)
    
    assert metrics['accuracy'] == 0.70
    assert metrics['precision'] == 4.0 / (4.0 + 1.0) # 0.80
    assert metrics['recall'] == 4.0 / (4.0 + 2.0) # 0.67
    assert metrics['confusion_matrix']['fp'] == 1
    assert metrics['confusion_matrix']['fn'] == 2
    assert metrics['financial_cost']['total_cost'] == 1 * 10.0 + 2 * 500.0

def test_no_perfect_separation():
    """Verify that no single numeric feature acts as a perfect label discriminator."""
    df = generate_synthetic_data(num_samples=1000, seed=42)
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    for col in numeric_cols:
        if col == 'label':
            continue
        stats = df.groupby('label')[col].agg(['min', 'max'])
        # Check if ranges overlap
        overlap = not (stats.loc[0, 'max'] < stats.loc[1, 'min'] or stats.loc[1, 'max'] < stats.loc[0, 'min'])
        assert overlap, f"Feature '{col}' perfectly separates normal and fraud classes."
