import pandas as pd
import numpy as np

# Define our feature list
FEATURE_COLS = [
    'amount',
    'account_age_days',
    'login_attempts_24h',
    'failed_logins_24h',
    'device_changes_7d',
    'payment_method_changes_7d',
    'profile_changes_24h',
    'transactions_24h',
    'average_transaction_amount',
    'amount_deviation',
    'shared_device_count',
    'shared_ip_count',
    'velocity_score',
    # Encoded categoricals
    'currency_USD',
    'payment_method_card',
    'payment_method_netbanking',
    'payment_method_upi',
    'status_captured',
    'status_failed',
    'status_refunded'
]

def preprocess_data(df, is_training=False):
    """
    Transforms raw dataframe into feature matrix.
    If is_training is True, returns (X, y), else just X.
    """
    # Create copy to avoid modifying original
    df_feat = df.copy()
    
    # Fill NAs
    df_feat['amount'] = df_feat['amount'].fillna(0.0)
    df_feat['account_age_days'] = df_feat['account_age_days'].fillna(0)
    df_feat['login_attempts_24h'] = df_feat['login_attempts_24h'].fillna(0)
    df_feat['failed_logins_24h'] = df_feat['failed_logins_24h'].fillna(0)
    df_feat['device_changes_7d'] = df_feat['device_changes_7d'].fillna(0)
    df_feat['payment_method_changes_7d'] = df_feat['payment_method_changes_7d'].fillna(0)
    df_feat['profile_changes_24h'] = df_feat['profile_changes_24h'].fillna(0)
    df_feat['transactions_24h'] = df_feat['transactions_24h'].fillna(0)
    df_feat['average_transaction_amount'] = df_feat['average_transaction_amount'].fillna(0.0)
    df_feat['amount_deviation'] = df_feat['amount_deviation'].fillna(1.0)
    df_feat['shared_device_count'] = df_feat['shared_device_count'].fillna(1)
    df_feat['shared_ip_count'] = df_feat['shared_ip_count'].fillna(1)
    df_feat['velocity_score'] = df_feat['velocity_score'].fillna(0.0)
    
    # Categorical: Currency
    df_feat['currency_USD'] = (df_feat['currency'] == 'USD').astype(int)
    
    # Categorical: Payment Method
    df_feat['payment_method_card'] = (df_feat['payment_method'] == 'card').astype(int)
    df_feat['payment_method_netbanking'] = (df_feat['payment_method'] == 'netbanking').astype(int)
    df_feat['payment_method_upi'] = (df_feat['payment_method'] == 'upi').astype(int)
    
    # Categorical: Status
    df_feat['status_captured'] = (df_feat['transaction_status'] == 'captured').astype(int)
    df_feat['status_failed'] = (df_feat['transaction_status'] == 'failed').astype(int)
    df_feat['status_refunded'] = (df_feat['transaction_status'] == 'refunded').astype(int)
    
    # Filter features
    X = df_feat[FEATURE_COLS]
    
    if is_training and 'label' in df_feat.columns:
        y = df_feat['label'].astype(int)
        return X, y
    
    return X
