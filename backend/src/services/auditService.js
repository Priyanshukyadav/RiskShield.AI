/**
 * Audit Log Service
 * Handles creation and querying of immutable audit trail records.
 */

const { v4: uuidv4 } = require('uuid');
const { AuditLog } = require('../models');
const logger = require('../utils/logger');

const createAuditLog = async (auditData) => {
  const auditId = auditData.auditId || `AUD-${uuidv4().split('-')[0].toUpperCase()}`;
  
  const logEntry = {
    auditId,
    eventId: auditData.eventId,
    timestamp: auditData.timestamp || new Date(),
    riskScore: auditData.riskScore,
    riskLevel: auditData.riskLevel,
    modelVersion: auditData.modelVersion || 'v1.0.0',
    policyVersion: auditData.policyVersion || 'v1.0.0',
    aiInvestigationId: auditData.aiInvestigationId || null,
    recommendedAction: auditData.recommendedAction,
    finalAction: auditData.finalAction || null,
    reviewer: auditData.reviewer || null,
    reviewReason: auditData.reviewReason || null
  };

  if (require('mongoose').connection.readyState === 1) {
    try {
      const doc = await AuditLog.create(logEntry);
      return doc.toObject();
    } catch (err) {
      logger.warn(`Failed to save audit log to DB: ${err.message}`);
    }
  }
  return logEntry;
};

const getAuditLogs = async (query = {}, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  try {
    const [auditLogs, total] = await Promise.all([
      AuditLog.find(query).sort({ timestamp: -1 }).skip(skip).limit(limit).lean(),
      AuditLog.countDocuments(query)
    ]);
    return { auditLogs, total, page, limit };
  } catch (err) {
    logger.warn(`Database query failed for audit logs: ${err.message}`);
    return { auditLogs: [], total: 0, page, limit };
  }
};

module.exports = {
  createAuditLog,
  getAuditLogs
};
