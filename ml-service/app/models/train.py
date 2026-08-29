import os
import json
import joblib
import pandas as pd
from datetime import datetime

from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier

from app.data.generator import generate_synthetic_data, split_and_save_data
from app.features.pipeline import preprocess_data, FEATURE_COLS
from app.models.baseline import BaselineDetector
from app.evaluation.metrics import compute_metrics

def run_training_pipeline(seed=42):
    # Setup paths
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
    data_dir = os.path.join(root_dir, 'data', 'generated')
    model_dir = os.path.join(root_dir, 'ml-service', 'app', 'models', 'saved')
    eval_dir = os.path.join(root_dir, 'data', 'evaluation')
    
    os.makedirs(model_dir, exist_ok=True)
    os.makedirs(eval_dir, exist_ok=True)
    
    # 1. Load or Generate Dataset
    train_path = os.path.join(data_dir, 'train.csv')
    val_path = os.path.join(data_dir, 'val.csv')
    test_path = os.path.join(data_dir, 'test.csv')
    
    if not (os.path.exists(train_path) and os.path.exists(val_path) and os.path.exists(test_path)):
        print("Data files missing. Generating new synthetic dataset...")
        df = generate_synthetic_data(num_samples=50000, seed=seed)
        train_df, val_df, test_df = split_and_save_data(df, data_dir, seed=seed)
    else:
        print("Loading existing data files...")
        train_df = pd.read_csv(train_path)
        val_df = pd.read_csv(val_path)
        test_df = pd.read_csv(test_path)
        
    print(f"Loaded Train: {len(train_df)} rows, Val: {len(val_df)} rows, Test: {len(test_df)} rows")
    
    # 2. Extract Features
    X_train, y_train = preprocess_data(train_df, is_training=True)
    X_val, y_val = preprocess_data(val_df, is_training=True)
    
    # Compute feature summaries for explainability and scaling
    train_summary = {
        'mean': X_train.mean().to_dict(),
        'std': X_train.std().to_dict()
    }
    joblib.dump(train_summary, os.path.join(model_dir, 'train_summary.joblib'))
    
    # 3. Initialize Models
    models = {
        'LogisticRegression': LogisticRegression(max_iter=1000, random_state=seed),
        'RandomForest': RandomForestClassifier(n_estimators=100, random_state=seed, n_jobs=-1),
        'GradientBoosting': GradientBoostingClassifier(random_state=seed)
    }
    
    # 4. Train Models
    trained_models = {}
    for name, model in models.items():
        print(f"Training {name}...")
        model.fit(X_train, y_train)
        trained_models[name] = model
        
    # Baseline
    baseline = BaselineDetector()
    
    # 5. Evaluate on Validation Set (Model Selection)
    validation_results = {}
    
    # Baseline Eval
    baseline_val_preds = baseline.predict(val_df)
    baseline_val_metrics = compute_metrics(y_val, baseline_val_preds)
    validation_results['Baseline'] = baseline_val_metrics
    
    # ML Models Eval
    for name, model in trained_models.items():
        val_preds = model.predict(X_val)
        val_metrics = compute_metrics(y_val, val_preds)
        validation_results[name] = val_metrics
        
    print("\n--- VALIDATION SET RESULTS (Model Selection) ---")
    for name, metrics in validation_results.items():
        cost = metrics['financial_cost']['total_cost']
        print(f"{name:20} - F1: {metrics['f1']:.4f} | Precision: {metrics['precision']:.4f} | Recall: {metrics['recall']:.4f} | FPR: {metrics['fpr']:.4f} | FNR: {metrics['fnr']:.4f} | Total Cost: {cost:,.2f} INR")
        
    # Save model selection results
    with open(os.path.join(eval_dir, 'model_selection_results.json'), 'w') as f:
        json.dump(validation_results, f, indent=2)
        
    # 6. Select Best Model (Criteria: Lowest financial cost on Validation Set)
    best_model_name = None
    lowest_cost = float('inf')
    
    # We exclude baseline from ML selection, but can compare
    for name in trained_models.keys():
        cost = validation_results[name]['financial_cost']['total_cost']
        if cost < lowest_cost:
            lowest_cost = cost
            best_model_name = name
            
    print(f"\nSelected best model: {best_model_name} (Lowest Validation Cost: {lowest_cost:,.2f} INR)")
    
    best_model = trained_models[best_model_name]
    
    # Save Best Model
    joblib.dump(best_model, os.path.join(model_dir, 'best_model.joblib'))
    
    # Save model metadata
    metadata = {
        'dataset_version': '1.0.0-synthetic',
        'model_version': f"1.0.0-{best_model_name}",
        'feature_version': '1.0.0',
        'random_seed': seed,
        'training_timestamp': datetime.utcnow().isoformat() + "Z",
        'selected_model_name': best_model_name
    }
    with open(os.path.join(model_dir, 'model_metadata.json'), 'w') as f:
        json.dump(metadata, f, indent=2)
        
    # 7. Evaluate Selected Model and Baseline on Held-out Test Set
    X_test, y_test = preprocess_data(test_df, is_training=True)
    
    # Evaluate Baseline on Test
    baseline_test_preds = baseline.predict(test_df)
    baseline_test_metrics = compute_metrics(y_test, baseline_test_preds)
    
    # Evaluate Best ML Model on Test
    best_model_test_preds = best_model.predict(X_test)
    best_model_test_metrics = compute_metrics(y_test, best_model_test_preds)
    
    final_test_results = {
        'Baseline': baseline_test_metrics,
        best_model_name: best_model_test_metrics,
        'metadata': metadata
    }
    
    with open(os.path.join(eval_dir, 'test_metrics.json'), 'w') as f:
        json.dump(final_test_results, f, indent=2)
        
    print("\n--- FINAL HELD-OUT TEST SET RESULTS ---")
    for name in ['Baseline', best_model_name]:
        metrics = final_test_results[name]
        cost = metrics['financial_cost']['total_cost']
        print(f"{name:20} - F1: {metrics['f1']:.4f} | Precision: {metrics['precision']:.4f} | Recall: {metrics['recall']:.4f} | FPR: {metrics['fpr']:.4f} | FNR: {metrics['fnr']:.4f} | Total Cost: {cost:,.2f} INR")
        
    print("\nTraining and Evaluation pipeline finished successfully.")
    return validation_results, final_test_results

if __name__ == '__main__':
    run_training_pipeline(seed=42)
