const mongoose = require('mongoose');

const modelEvaluationSchema = new mongoose.Schema({
  modelVersion: {
    type: String,
    required: true,
    index: true
  },
  datasetVersion: {
    type: String,
    required: true
  },
  featureVersion: {
    type: String,
    required: true
  },
  randomSeed: {
    type: Number,
    required: true
  },
  accuracy: {
    type: Number,
    required: true
  },
  precision: {
    type: Number,
    required: true
  },
  recall: {
    type: Number,
    required: true
  },
  f1Score: {
    type: Number,
    required: true
  },
  falsePositiveRate: {
    type: Number,
    required: true
  },
  falseNegativeRate: {
    type: Number,
    required: true
  },
  confusionMatrix: {
    tp: { type: Number, required: true },
    fp: { type: Number, required: true },
    tn: { type: Number, required: true },
    fn: { type: Number, required: true }
  },
  falsePositiveCost: {
    type: Number,
    required: true
  },
  falseNegativeCost: {
    type: Number,
    required: true
  },
  totalRiskCost: {
    type: Number,
    required: true
  },
  costConfig: {
    falsePositiveCost: { type: Number, required: true },
    falseNegativeCost: { type: Number, required: true }
  },
  evaluatedAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

module.exports = mongoose.model('ModelEvaluation', modelEvaluationSchema);
