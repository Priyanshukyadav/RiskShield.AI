const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  transactionId: {
    type: String,
    required: true,
    index: true
  },
  timestamp: {
    type: Date,
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    required: true
  },
  paymentMethod: {
    type: String,
    required: true
  },
  transactionStatus: {
    type: String,
    required: true
  },
  accountAgeDays: {
    type: Number,
    required: true
  },
  deviceId: {
    type: String,
    required: true
  },
  ipHash: {
    type: String,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  loginAttempts24h: {
    type: Number,
    required: true
  },
  failedLogins24h: {
    type: Number,
    required: true
  },
  deviceChanges7d: {
    type: Number,
    required: true
  },
  paymentMethodChanges7d: {
    type: Number,
    required: true
  },
  profileChanges24h: {
    type: Number,
    required: true
  },
  transactions24h: {
    type: Number,
    required: true
  },
  averageTransactionAmount: {
    type: Number,
    required: true
  },
  amountDeviation: {
    type: Number,
    required: true
  },
  sharedDeviceCount: {
    type: Number,
    required: true
  },
  sharedIpCount: {
    type: Number,
    required: true
  },
  velocityScore: {
    type: Number,
    required: true
  },
  label: {
    type: Number,
    default: 0
  },
  source: {
    type: String,
    enum: ['simulator', 'api', 'razorpay'],
    default: 'api'
  },
  synthetic: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: { createdAt: 'createdAt', updatedAt: false }
});

// Compound/additional indexes as required
eventSchema.index({ timestamp: -1 });

module.exports = mongoose.model('Event', eventSchema);
