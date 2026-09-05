const crypto = require('crypto');
const PaymentEventProvider = require('./paymentProvider');
const config = require('../config');
const logger = require('../utils/logger');

class RazorpayPaymentEventProvider extends PaymentEventProvider {
  constructor() {
    super('razorpay');
    this.keyId = config.razorpay.keyId;
    this.keySecret = config.razorpay.keySecret;
    this.webhookSecret = config.razorpay.webhookSecret || config.razorpay.keySecret;
  }

  isAvailable() {
    return Boolean(this.keyId && this.keySecret);
  }

  verifyWebhookSignature(body, signature, secret) {
    const sec = secret || this.webhookSecret || this.keySecret;
    if (!signature || !sec) return false;
    try {
      const payloadStr = typeof body === 'string' ? body : JSON.stringify(body);
      const expectedSignature = crypto
        .createHmac('sha256', sec)
        .update(payloadStr)
        .digest('hex');

      const expectedBuf = Buffer.from(expectedSignature);
      const sigBuf = Buffer.from(signature);

      if (expectedBuf.length !== sigBuf.length) {
        return false;
      }
      return crypto.timingSafeEqual(expectedBuf, sigBuf);
    } catch (err) {
      logger.error(`Webhook signature verification error: ${err.message}`);
      return false;
    }
  }

  transformEvent(razorpayPayload) {
    const eventType = razorpayPayload.event || 'payment.captured';
    const payloadEntity = razorpayPayload.payload?.payment?.entity || razorpayPayload.entity || razorpayPayload;
    const notes = payloadEntity.notes || {};

    let status = 'COMPLETED';
    if (payloadEntity.status === 'failed' || eventType === 'payment.failed') {
      status = 'FAILED';
    } else if (payloadEntity.status === 'authorized') {
      status = 'AUTHORIZED';
    } else if (payloadEntity.status === 'captured' || eventType === 'payment.captured') {
      status = 'COMPLETED';
    }

    const amountInRupees = payloadEntity.amount ? payloadEntity.amount / 100 : (notes.amount || 0);

    return {
      eventId: `EVT-RZP-${payloadEntity.id || Date.now()}`,
      userId: notes.userId || `USR-RZP-${payloadEntity.contact || 'ANONYMOUS'}`,
      transactionId: payloadEntity.id || `pay_${Date.now()}`,
      timestamp: payloadEntity.created_at ? new Date(payloadEntity.created_at * 1000) : new Date(),
      amount: amountInRupees,
      currency: payloadEntity.currency || 'INR',
      paymentMethod: (payloadEntity.method || notes.paymentMethod || 'CARD').toUpperCase(),
      transactionStatus: status,
      accountAgeDays: notes.accountAgeDays !== undefined ? Number(notes.accountAgeDays) : 30,
      deviceId: notes.deviceId || `DEV-RZP-${payloadEntity.contact || 'UNKNOWN'}`,
      ipHash: notes.ipHash || payloadEntity.ip || 'IP-RZP-192.168.1.1',
      location: notes.location || 'Mumbai, IN',
      loginAttempts24h: notes.loginAttempts24h !== undefined ? Number(notes.loginAttempts24h) : 1,
      failedLogins24h: notes.failedLogins24h !== undefined ? Number(notes.failedLogins24h) : 0,
      deviceChanges7d: notes.deviceChanges7d !== undefined ? Number(notes.deviceChanges7d) : 0,
      paymentMethodChanges7d: notes.paymentMethodChanges7d !== undefined ? Number(notes.paymentMethodChanges7d) : 0,
      profileChanges24h: notes.profileChanges24h !== undefined ? Number(notes.profileChanges24h) : 0,
      transactions24h: notes.transactions24h !== undefined ? Number(notes.transactions24h) : 1,
      averageTransactionAmount: notes.averageTransactionAmount !== undefined ? Number(notes.averageTransactionAmount) : amountInRupees,
      amountDeviation: notes.amountDeviation !== undefined ? Number(notes.amountDeviation) : 0,
      sharedDeviceCount: notes.sharedDeviceCount !== undefined ? Number(notes.sharedDeviceCount) : 1,
      sharedIpCount: notes.sharedIpCount !== undefined ? Number(notes.sharedIpCount) : 1,
      velocityScore: notes.velocityScore !== undefined ? Number(notes.velocityScore) : 0.1,
      source: 'razorpay',
      synthetic: Boolean(notes.synthetic)
    };
  }
}

module.exports = RazorpayPaymentEventProvider;
