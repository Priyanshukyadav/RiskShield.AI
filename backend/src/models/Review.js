const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  incidentId: {
    type: String,
    required: true,
    index: true
  },
  reviewer: {
    type: String,
    required: true,
    index: true
  },
  decision: {
    type: String,
    enum: ['approved', 'rejected', 'escalated', 'false_positive'],
    required: true
  },
  reason: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Review', reviewSchema);
