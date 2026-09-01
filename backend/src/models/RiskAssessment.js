const mongoose = require('mongoose');

const riskAssessmentSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    index: true
  },
  riskScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  riskLevel: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH'],
    required: true,
    index: true
  },
  contributingSignals: [{
    type: String
  }],
  modelVersion: {
    type: String,
    required: true
  },
  featureVector: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  mlServiceResponse: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: { createdAt: 'createdAt', updatedAt: false }
});

riskAssessmentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('RiskAssessment', riskAssessmentSchema);
