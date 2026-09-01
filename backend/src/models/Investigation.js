const mongoose = require('mongoose');

const investigationSchema = new mongoose.Schema({
  investigationId: {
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
  provider: {
    type: String,
    enum: ['openai', 'deterministic_fallback'],
    required: true
  },
  summary: {
    type: String,
    required: true
  },
  riskLevel: {
    type: String,
    required: true
  },
  confidence: {
    type: Number,
    required: true
  },
  keySignals: [{
    type: String
  }],
  possibleScenario: {
    type: String,
    required: true
  },
  recommendedAction: {
    type: String,
    required: true
  },
  reasoning: {
    type: String,
    required: true
  },
  latencyMs: {
    type: Number,
    required: true
  }
}, {
  timestamps: { createdAt: 'createdAt', updatedAt: false }
});

module.exports = mongoose.model('Investigation', investigationSchema);
