/**
 * End-to-End Risk Engine Pipeline
 * Orchestrates: Event Storage → Feature Extraction → ML Risk Scoring → AI Investigation → Policy Engine → Incident Creation → Audit Log
 */

const { v4: uuidv4 } = require('uuid');
const { Event, RiskAssessment } = require('../models');
const { extractFeatures } = require('./featureExtractor');
const { predictRisk } = require('./mlClient');
const { runInvestigation } = require('./aiInvestigator');
const { evaluatePolicy } = require('./policyEngine');
const { createIncident } = require('./incidentService');
const { createAuditLog } = require('./auditService');
const logger = require('../utils/logger');

const processEvent = async (eventData) => {
  const eventId = eventData.eventId || `EVT-${uuidv4().split('-')[0].toUpperCase()}`;
  const transactionId = eventData.transactionId || `TXN-${uuidv4().split('-')[0].toUpperCase()}`;
  const userId = eventData.userId || `USR-${uuidv4().split('-')[0].toUpperCase()}`;

  const fullEvent = {
    eventId,
    userId,
    transactionId,
    timestamp: eventData.timestamp ? new Date(eventData.timestamp) : new Date(),
    amount: Number(eventData.amount || 0),
    currency: eventData.currency || 'INR',
    paymentMethod: eventData.paymentMethod || 'UPI',
    transactionStatus: eventData.transactionStatus || 'PENDING',
    accountAgeDays: Number(eventData.accountAgeDays || 30),
    deviceId: eventData.deviceId || 'DEV-DEFAULT',
    ipHash: eventData.ipHash || 'HASH-DEFAULT',
    location: eventData.location || 'Mumbai, IN',
    loginAttempts24h: Number(eventData.loginAttempts24h || 1),
    failedLogins24h: Number(eventData.failedLogins24h || 0),
    deviceChanges7d: Number(eventData.deviceChanges7d || 0),
    paymentMethodChanges7d: Number(eventData.paymentMethodChanges7d || 0),
    profileChanges24h: Number(eventData.profileChanges24h || 0),
    transactions24h: Number(eventData.transactions24h || 1),
    averageTransactionAmount: Number(eventData.averageTransactionAmount || eventData.amount || 100),
    amountDeviation: Number(eventData.amountDeviation || 0),
    sharedDeviceCount: Number(eventData.sharedDeviceCount || 0),
    sharedIpCount: Number(eventData.sharedIpCount || 0),
    velocityScore: Number(eventData.velocityScore || 0.1),
    label: Number(eventData.label || 0),
    source: eventData.source || 'api',
    synthetic: Boolean(eventData.synthetic || false)
  };

  // 1. Save Event document if DB connected
  let savedEvent = fullEvent;
  if (require('mongoose').connection.readyState === 1) {
    try {
      savedEvent = (await Event.create(fullEvent)).toObject();
    } catch (err) {
      logger.warn(`Could not persist event to DB: ${err.message}`);
    }
  }

  // 2. Feature Extraction
  const { featureVector, contributingSignals } = extractFeatures(savedEvent);

  // 3. ML Risk Scoring
  const mlResult = await predictRisk(featureVector, contributingSignals);

  // 4. Save Risk Assessment document
  const riskAssessmentData = {
    eventId,
    riskScore: mlResult.riskScore,
    riskLevel: mlResult.riskLevel,
    contributingSignals: mlResult.contributingSignals,
    modelVersion: mlResult.modelVersion,
    featureVector,
    mlServiceResponse: mlResult.mlServiceResponse
  };

  let savedRiskAssessment = riskAssessmentData;
  if (require('mongoose').connection.readyState === 1) {
    try {
      savedRiskAssessment = (await RiskAssessment.create(riskAssessmentData)).toObject();
    } catch (err) {
      logger.warn(`Could not persist risk assessment to DB: ${err.message}`);
    }
  }

  // 5. AI Investigation
  const aiResult = await runInvestigation(savedEvent, savedRiskAssessment);

  // 6. Policy Engine Evaluation
  const policyResult = evaluatePolicy(savedRiskAssessment, aiResult);

  // 7. Incident Creation (if step-up verification or manual review required)
  const incident = await createIncident(savedEvent, savedRiskAssessment, aiResult, policyResult);

  // 8. Audit Log Creation
  const auditLog = await createAuditLog({
    eventId,
    riskScore: savedRiskAssessment.riskScore,
    riskLevel: savedRiskAssessment.riskLevel,
    modelVersion: savedRiskAssessment.modelVersion,
    policyVersion: policyResult.policyVersion,
    aiInvestigationId: aiResult ? aiResult.investigationId : null,
    recommendedAction: policyResult.policyDecision,
    finalAction: policyResult.policyDecision
  });

  return {
    event: savedEvent,
    riskAssessment: savedRiskAssessment,
    investigation: aiResult,
    policyResult,
    incident,
    auditLog
  };
};

module.exports = {
  processEvent
};
