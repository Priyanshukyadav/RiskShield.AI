import os
import json
import joblib
import pandas as pd
import numpy as np
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional

from app.features.pipeline import preprocess_data, FEATURE_COLS
from app.models.baseline import BaselineDetector
from app.utils.explainability import explain_prediction
from app.evaluation.metrics import compute_metrics

app = FastAPI(
    title="RiskShield AI - ML Service",
    description="Machine Learning service for risk scoring and model evaluation.",
    version="1.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for loaded model artifacts
model = None
train_summary = None
model_metadata = None
baseline_fallback = BaselineDetector()

# Paths
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MODEL_DIR = os.path.join(ROOT_DIR, 'ml-service', 'app', 'models', 'saved')
DATA_DIR = os.path.join(ROOT_DIR, 'data', 'generated')

def load_model_artifacts():
    global model, train_summary, model_metadata
    try:
        best_model_path = os.path.join(MODEL_DIR, 'best_model.joblib')
        summary_path = os.path.join(MODEL_DIR, 'train_summary.joblib')
        metadata_path = os.path.join(MODEL_DIR, 'model_metadata.json')
        
        if os.path.exists(best_model_path) and os.path.exists(summary_path):
            model = joblib.load(best_model_path)
            train_summary = joblib.load(summary_path)
            if os.path.exists(metadata_path):
                with open(metadata_path, 'r') as f:
                    model_metadata = json.load(f)
            print("Successfully loaded ML model artifacts.")
        else:
            print("ML model artifacts not found. Active fallback: Baseline Rule-based Detector.")
    except Exception as e:
        print(f"Error loading model artifacts: {e}. Active fallback: Baseline.")

@app.on_event("startup")
def startup_event():
    load_model_artifacts()

class EventInput(BaseModel):
    event_id: str
    user_id: str
    transaction_id: str
    timestamp: str
    amount: float
    currency: str
    payment_method: str
    transaction_status: str
    account_age_days: int
    device_id: str
    ip_hash: str
    location: str
    login_attempts_24h: int
    failed_logins_24h: int
    device_changes_7d: int
    payment_method_changes_7d: int
    profile_changes_24h: int
    transactions_24h: int
    average_transaction_amount: float
    amount_deviation: float
    shared_device_count: int
    shared_ip_count: int
    velocity_score: float

class EvidenceItem(BaseModel):
    feature: str
    value: float
    contribution: float
    reason: str

class PredictionResponse(BaseModel):
    risk_score: int
    is_suspicious: bool
    evidence: List[EvidenceItem]
    model_version: str

@app.get("/health")
def health():
    """Health check endpoint."""
    return {
        "status": "ok", 
        "service": "ml-service",
        "model_loaded": model is not None
    }

@app.get("/model/info")
def model_info():
    """Returns metadata about the active ML model."""
    load_model_artifacts() # Reload in case a new model was trained
    if model is not None and model_metadata is not None:
        return {
            "status": "active",
            "model_type": type(model).__name__,
            "metadata": model_metadata
        }
    return {
        "status": "fallback",
        "model_type": "BaselineDetector",
        "info": "Heuristic baseline rule detector. Train ML models to activate primary scorer."
    }

@app.post("/predict", response_model=PredictionResponse)
def predict(event: EventInput):
    """
    Evaluates an event and returns a 0-100 risk score and explanation.
    """
    global model, train_summary, model_metadata
    
    # Reload artifacts in case they just got trained
    if model is None:
        load_model_artifacts()
        
    # Convert input to DataFrame
    event_dict = event.dict()
    df = pd.DataFrame([event_dict])
    
    # Preprocess
    X = preprocess_data(df)
    
    # Predict probability
    if model is not None:
        # Get probability of class 1 (fraud)
        prob = float(model.predict_proba(X)[0][1])
        risk_score = round(prob * 100)
        is_suspicious = risk_score >= 50 # Default threshold
        model_ver = model_metadata.get('model_version', '1.0.0-ml') if model_metadata else '1.0.0-ml'
        
        # Explain prediction
        evidence_list = explain_prediction(model, X.iloc[0], FEATURE_COLS, train_summary)
    else:
        # Fallback baseline
        prob = float(baseline_fallback.predict_proba(df)[0][1])
        risk_score = round(prob * 100)
        is_suspicious = risk_score >= 50
        model_ver = "1.0.0-baseline"
        
        # Produce baseline evidence
        evidence_list = []
        # Simple manual explanations for baseline rules
        if df['failed_logins_24h'].iloc[0] >= 4 and df['device_changes_7d'].iloc[0] >= 1:
            evidence_list.append({
                'feature': 'failed_logins_24h',
                'value': float(df['failed_logins_24h'].iloc[0]),
                'contribution': 0.8,
                'reason': "high failed logins on new device (ATO pattern)"
            })
        if df['velocity_score'].iloc[0] >= 0.80 or df['transactions_24h'].iloc[0] >= 10:
            evidence_list.append({
                'feature': 'velocity_score',
                'value': float(df['velocity_score'].iloc[0]),
                'contribution': 0.9,
                'reason': "high velocity transaction pattern"
            })
        if df['amount_deviation'].iloc[0] >= 4.0 and df['device_changes_7d'].iloc[0] >= 1:
            evidence_list.append({
                'feature': 'amount_deviation',
                'value': float(df['amount_deviation'].iloc[0]),
                'contribution': 0.85,
                'reason': "high amount deviation on new device"
            })
        if df['shared_device_count'].iloc[0] >= 3 and df['shared_ip_count'].iloc[0] >= 4:
            evidence_list.append({
                'feature': 'shared_device_count',
                'value': float(df['shared_device_count'].iloc[0]),
                'contribution': 0.75,
                'reason': "shared device and IP harvesting pattern"
            })
            
    # Return formatted response
    return PredictionResponse(
        risk_score=risk_score,
        is_suspicious=is_suspicious,
        evidence=evidence_list,
        model_version=model_ver
    )

@app.post("/evaluate")
def evaluate(dataset_path: Optional[str] = None):
    """
    Runs model evaluation on the test dataset.
    """
    global model
    if model is None:
        load_model_artifacts()
        
    path = dataset_path if dataset_path else os.path.join(DATA_DIR, 'test.csv')
    
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail=f"Dataset file not found at {path}. Generate data first.")
        
    test_df = pd.read_csv(path)
    X_test, y_test = preprocess_data(test_df, is_training=True)
    
    # Evaluate Baseline
    baseline = BaselineDetector()
    baseline_preds = baseline.predict(test_df)
    baseline_metrics = compute_metrics(y_test, baseline_preds)
    
    # Evaluate ML Model
    if model is not None:
        model_preds = model.predict(X_test)
        model_metrics = compute_metrics(y_test, model_preds)
        model_type = type(model).__name__
    else:
        model_metrics = None
        model_type = None
        
    return {
        "dataset_evaluated": path,
        "total_records": len(test_df),
        "baseline_metrics": baseline_metrics,
        "ml_model_type": model_type,
        "ml_model_metrics": model_metrics
    }
