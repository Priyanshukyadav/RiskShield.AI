const crypto = require('crypto');
const PaymentEventProvider = require('./paymentProvider');
const config = require('../config');
const logger = require('../utils/logger');

class RazorpayPaymentEventProvider extends PaymentEventProvider {
  constructor() {
    super('razorpay');
    this.keyId = config.razorpay.keyId;
    this.keySecret = config.razorpay.keySecret;
  }

  isAvailable() {
    return Boolean(this.keyId && this.keySecret);
  }

  verifyWebhookSignature(body, signature, secret) {
    if (!signature || !secret) return false;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(typeof body === 'string' ? body : JSON.stringify(body))
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature));
  }

  transformEvent(razorpayPayload) {
    const payloadEntity = razorpayPayload.payload?.payment?.entity || razorpayPayload;

    return {
      eventId: `EVT-RZP-${payloadEntity.id || Date.now()}`,
      userId: payloadEntity.notes?.userId || `USR-RZP-${payloadEntity.contact || 'ANONYMOUS'}`,
      transactionId: payloadEntity.id || `pay_${Date.now()}`,
      timestamp: payloadEntity.created_at ? new Date(payloadEntity.created_at * 1000) : new Date(),
      amount: payloadEntity.amount ? payloadEntity.amount / 100 : 0,
      currency: payloadEntity.currency || 'INR',
      paymentMethod: (payloadEntity.method || 'card').toUpperCase(),
      transactionStatus: payloadEntity.status === 'captured' ? 'COMPLETED' : 'PENDING',
      accountAgeDays: 30,
      deviceId: payloadEntity.notes?.deviceId || 'DEV-RZP-UNKNOWN',
      ipHash: payloadEntity.ip || 'IP-RZP-UNKNOWN',
      location: 'India',
      loginAttempts24h: 1,
      failedLogins24h: 0,
      deviceChanges7d: 0,
      paymentMethodChanges7d: 0,
      profileChanges24h: 0,
      transactions24h: 1,
      averageTransactionAmount: payloadEntity.amount ? payloadEntity.amount / 100 : 0,
      amountDeviation: 0,
      sharedDeviceCount: 1,
      sharedIpCount: 1,
      velocityScore: 0.1,
      source: 'razorpay',
      synthetic: false
    };
  }
}

module.exports = RazorpayPaymentEventProvider;
