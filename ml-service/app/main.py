"""
RiskShield AI - ML Service
FastAPI application for ML risk scoring and evaluation.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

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


@app.get("/health")
def health():
    """Health check endpoint."""
    return {"status": "ok", "service": "ml-service"}


# Note: /predict, /evaluate, /model/info endpoints will be added in Phase 2.
