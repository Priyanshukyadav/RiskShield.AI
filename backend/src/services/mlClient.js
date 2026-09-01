/**
 * ML Service Client
 * Calls the Python FastAPI ML Service for predictions with graceful fallback.
 */

const axios = require('axios');
const config = require('../config');
const logger = require('../utils/logger');

const predictRisk = async (featureVector, contributingSignals = []) => {
  try {
    const response = await axios.post(`${config.mlService.url}/predict`, {
      features: featureVector
    }, {
      timeout: 3000
    });

    if (response.data && typeof response.data.risk_score === 'number') {
      const riskScore = Math.min(100, Math.max(0, response.data.risk_score));
      let riskLevel = response.data.risk_level || 'LOW';
      if (riskScore >= 70) riskLevel = 'HIGH';
      else if (riskScore >= 40) riskLevel = 'MEDIUM';

      return {
        riskScore,
        riskLevel,
        contributingSignals: response.data.contributing_signals || contributingSignals,
        modelVersion: response.data.model_version || 'v1.0.0-ml',
        mlServiceResponse: response.data,
        isFallback: false
      };
    }
  } catch (err) {
    logger.warn(`ML Service predict call failed (${err.message}). Using rule-based fallback scoring.`);
  }

  // --- Rule-Based Fallback Scoring ---
  let score = 10;
  if (featureVector.failed_logins_24h >= 3) score += 25;
  if (featureVector.amount_deviation > featureVector.average_transaction_amount * 2) score += 20;
  if (featureVector.device_changes_7d >= 2) score += 15;
  if (featureVector.shared_device_count >= 3) score += 20;
  if (featureVector.shared_ip_count >= 4) score += 15;
  if (featureVector.velocity_score > 0.7) score += 20;
  if (featureVector.account_age_days < 7 && featureVector.amount > 5000) score += 25;

  const riskScore = Math.min(100, score);
  let riskLevel = 'LOW';
  if (riskScore >= 70) riskLevel = 'HIGH';
  else if (riskScore >= 40) riskLevel = 'MEDIUM';

  return {
    riskScore,
    riskLevel,
    contributingSignals,
    modelVersion: 'v1.0.0-fallback-rules',
    mlServiceResponse: { fallback: true, reason: 'ML service unreachable or returned error' },
    isFallback: true
  };
};

module.exports = {
  predictRisk
};
