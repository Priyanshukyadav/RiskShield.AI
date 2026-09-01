const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  incidentId: {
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
  userId: {
    type: String,
    required: true,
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
  contributingSignals: [{
    type: String
  }],
  investigationId: {
    type: String
  },
  policyDecision: {
    type: String,
    enum: ['ALLOW', 'ADDITIONAL_VERIFICATION', 'MANUAL_REVIEW'],
    required: true
  },
  policyVersion: {
    type: String,
    required: true
  },
  matchedRule: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'escalated', 'false_positive'],
    default: 'pending',
    index: true
  },
  assignedTo: {
    type: String
  }
}, {
  timestamps: true
});

incidentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Incident', incidentSchema);
