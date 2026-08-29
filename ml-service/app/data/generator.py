import os
import random
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

def generate_synthetic_data(num_samples=50000, seed=42):
    """
    Generates a reproducible synthetic fintech security dataset with realistic, 
    overlapping normal and fraud patterns to prevent trivial label leakage.
    """
    np.random.seed(seed)
    random.seed(seed)

    print(f"Generating {num_samples} synthetic events...")

    # Lists of values for generation
    currencies = ['INR', 'INR', 'INR', 'INR', 'USD'] # 80% INR, 20% USD
    payment_methods = ['upi', 'upi', 'card', 'card', 'netbanking']
    statuses = ['captured', 'captured', 'captured', 'failed', 'refunded']
    locations = ['Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad', 'New York', 'London']
    
    # Generate user pool to simulate repeat users
    num_users = int(num_samples / 5)
    users = [f"USR_{i:05d}" for i in range(1, num_users + 1)]
    user_avg_amounts = {u: float(np.random.lognormal(mean=6.9, sigma=0.6)) for u in users}
    user_locations = {u: random.choice(locations) for u in users}
    user_devices = {u: f"DEV_{''.join(random.choices('0123456789ABCDEF', k=8))}" for u in users}
    user_ips = {u: f"IP_{''.join(random.choices('0123456789ABCDEF', k=8))}" for u in users}
    user_account_ages = {u: int(np.random.randint(1, 1000)) for u in users}

    # Pre-generate some shared devices and IPs to simulate fraud rings
    shared_devices = [f"DEV_SHARED_{i}" for i in range(1, 10)]
    shared_ips = [f"IP_SHARED_{i}" for i in range(1, 10)]

    data = []
    start_time = datetime(2026, 8, 1, 0, 0, 0)

    # We want approximately 3% fraud rate
    fraud_prob = 0.03

    for i in range(num_samples):
        event_id = f"EVT_{''.join(random.choices('0123456789ABCDEF', k=12))}"
        transaction_id = f"TX_{''.join(random.choices('0123456789ABCDEF', k=12))}"
        
        # User selection
        user = random.choice(users)
        
        # Distribute events over 30 days
        timestamp = start_time + timedelta(
            days=random.randint(0, 29),
            hours=random.randint(0, 23),
            minutes=random.randint(0, 59),
            seconds=random.randint(0, 59)
        )
        timestamp_str = timestamp.isoformat() + "Z"
        
        # Baseline normal values for user
        avg_amount = user_avg_amounts[user]
        amount = float(np.random.lognormal(mean=np.log(avg_amount), sigma=0.3))
        currency = random.choice(currencies)
        payment_method = random.choice(payment_methods)
        status = np.random.choice(statuses, p=[0.85, 0.08, 0.05, 0.01, 0.01])
        account_age = user_account_ages[user]
        device = user_devices[user]
        ip = user_ips[user]
        location = user_locations[user]
        
        login_attempts_24h = int(np.random.poisson(lam=1.5)) + 1
        failed_logins_24h = int(np.random.binomial(n=login_attempts_24h, p=0.1))
        device_changes_7d = int(np.random.binomial(n=3, p=0.05))
        payment_method_changes_7d = int(np.random.binomial(n=3, p=0.05))
        profile_changes_24h = int(np.random.binomial(n=2, p=0.01))
        transactions_24h = int(np.random.poisson(lam=1.2)) + 1
        
        # Realism update: Legitimate events can also share devices/IPs, and velocity_score has beta distribution
        shared_device_count = int(np.random.poisson(lam=0.05)) + 1
        shared_ip_count = int(np.random.poisson(lam=0.35)) + 1
        velocity_score = float(np.random.beta(a=1.5, b=6.0))

        # Decide if this event is normal or suspicious
        is_fraud = np.random.random() < fraud_prob
        
        if is_fraud:
            # Assign a specific suspicious scenario
            scenario = random.choice(['ATO', 'VELOCITY', 'FRAUD_RING', 'PROFILE_CHANGE_SPIKE', 'WEAK_SIGNAL_COMBO'])
            
            if scenario == 'ATO':
                # Account Takeover: High failed logins, new device, high deviation, location change
                login_attempts_24h = random.randint(6, 15)
                failed_logins_24h = login_attempts_24h - random.randint(1, 2)
                device_changes_7d = random.randint(1, 3)
                device = f"DEV_{''.join(random.choices('0123456789ABCDEF', k=8))}" # New device
                location = random.choice([l for l in locations if l != user_locations[user]]) # Location change
                amount = avg_amount * random.uniform(3.5, 9.0)
                # ATO usually has high velocity but can overlap
                velocity_score = float(np.random.beta(a=5.0, b=2.0))
                shared_device_count = int(np.random.poisson(lam=0.15)) + 1
                shared_ip_count = int(np.random.poisson(lam=0.8)) + 1
                status = 'captured'
                
            elif scenario == 'VELOCITY':
                # Carding/Velocity: Young account, high transactions_24h, high velocity_score, multiple payment methods
                account_age = random.randint(0, 15)
                transactions_24h = random.randint(8, 20)
                velocity_score = float(np.random.beta(a=6.0, b=1.5))
                payment_method_changes_7d = random.randint(2, 4)
                amount = random.uniform(2000, 15000) if currency == 'INR' else random.uniform(50, 200)
                shared_device_count = int(np.random.poisson(lam=0.15)) + 1
                shared_ip_count = int(np.random.poisson(lam=0.8)) + 1
                
            elif scenario == 'FRAUD_RING':
                # Fraud Ring: shared devices/IPs, multiple user connections
                device = random.choice(shared_devices)
                ip = random.choice(shared_ips)
                shared_device_count = random.randint(2, 6)
                shared_ip_count = random.randint(3, 8)
                amount = avg_amount * random.uniform(2.0, 5.0)
                velocity_score = float(np.random.beta(a=4.0, b=3.0))
                
            elif scenario == 'PROFILE_CHANGE_SPIKE':
                # Profile updates followed by suspicious transaction
                profile_changes_24h = random.randint(2, 3)
                device_changes_7d = random.randint(1, 2)
                amount = avg_amount * random.uniform(2.5, 6.0)
                velocity_score = float(np.random.beta(a=3.5, b=3.5))
                failed_logins_24h = random.randint(1, 3)
                shared_device_count = int(np.random.poisson(lam=0.15)) + 1
                shared_ip_count = int(np.random.poisson(lam=0.8)) + 1
                
            elif scenario == 'WEAK_SIGNAL_COMBO':
                # Combination of multiple slightly elevated features (subtle fraud)
                login_attempts_24h = 3
                failed_logins_24h = 2
                device_changes_7d = 1
                payment_method_changes_7d = 1
                transactions_24h = 4
                shared_device_count = random.choice([1, 2])
                shared_ip_count = random.choice([1, 2, 3])
                amount = avg_amount * random.uniform(1.8, 2.8)
                velocity_score = float(np.random.beta(a=2.5, b=4.0))
                
            label = 1
        else:
            label = 0

        # Calculate amount deviation relative to avg amount
        amount_deviation = round(amount / avg_amount, 4) if avg_amount > 0 else 1.0
        amount = round(amount, 2)
        avg_amount = round(avg_amount, 2)

        data.append({
            'event_id': event_id,
            'user_id': user,
            'transaction_id': transaction_id,
            'timestamp': timestamp_str,
            'amount': amount,
            'currency': currency,
            'payment_method': payment_method,
            'transaction_status': status,
            'account_age_days': account_age,
            'device_id': device,
            'ip_hash': ip,
            'location': location,
            'login_attempts_24h': login_attempts_24h,
            'failed_logins_24h': failed_logins_24h,
            'device_changes_7d': device_changes_7d,
            'payment_method_changes_7d': payment_method_changes_7d,
            'profile_changes_24h': profile_changes_24h,
            'transactions_24h': transactions_24h,
            'average_transaction_amount': avg_amount,
            'amount_deviation': amount_deviation,
            'shared_device_count': shared_device_count,
            'shared_ip_count': shared_ip_count,
            'velocity_score': round(velocity_score, 4),
            'label': label
        })

    df = pd.DataFrame(data)
    # Sort by timestamp for chronological ordering
    df = df.sort_values('timestamp').reset_index(drop=True)
    return df

def split_and_save_data(df, output_dir, train_size=0.7, val_size=0.15, test_size=0.15, seed=42):
    """
    Splits the dataset into train, validation, and held-out test sets.
    Applies stratified splitting to keep the label distribution equal.
    """
    os.makedirs(output_dir, exist_ok=True)
    
    # Shuffle and split
    from sklearn.model_selection import train_test_split
    
    # Split train and temp (val + test)
    train_df, temp_df = train_test_split(
        df, 
        train_size=train_size, 
        random_state=seed, 
        stratify=df['label']
    )
    
    # Split temp into val and test
    relative_val_size = val_size / (val_size + test_size)
    val_df, test_df = train_test_split(
        temp_df, 
        train_size=relative_val_size, 
        random_state=seed, 
        stratify=temp_df['label']
    )
    
    # Save datasets
    df.to_csv(os.path.join(output_dir, 'synthetic_dataset.csv'), index=False)
    train_df.to_csv(os.path.join(output_dir, 'train.csv'), index=False)
    val_df.to_csv(os.path.join(output_dir, 'val.csv'), index=False)
    test_df.to_csv(os.path.join(output_dir, 'test.csv'), index=False)
    
    print(f"Data split saved under {output_dir}:")
    print(f"  Full dataset: {len(df)} rows")
    print(f"  Train set   : {len(train_df)} rows (fraud rate: {train_df['label'].mean():.2%})")
    print(f"  Val set     : {len(val_df)} rows (fraud rate: {val_df['label'].mean():.2%})")
    print(f"  Test set    : {len(test_df)} rows (fraud rate: {test_df['label'].mean():.2%})")
    
    return train_df, val_df, test_df

if __name__ == '__main__':
    # Make paths relative to root or absolute
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
    output_dir = os.path.join(root_dir, 'data', 'generated')
    
    df = generate_synthetic_data(num_samples=50000, seed=42)
    split_and_save_data(df, output_dir, seed=42)
