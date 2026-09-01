const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  auditId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  eventId: {
    type: String,
    required: true,
    index: true
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  riskScore: {
    type: Number,
    required: true
  },
  riskLevel: {
    type: String,
    required: true
  },
  modelVersion: {
    type: String,
    required: true
  },
  policyVersion: {
    type: String,
    required: true
  },
  aiInvestigationId: {
    type: String
  },
  recommendedAction: {
    type: String,
    required: true
  },
  finalAction: {
    type: String
  },
  reviewer: {
    type: String
  },
  reviewReason: {
    type: String
  }
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
