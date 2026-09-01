const PaymentEventProvider = require('./paymentProvider');

class MockPaymentEventProvider extends PaymentEventProvider {
  constructor() {
    super('mock');
  }

  transformEvent(rawPayload) {
    return {
      eventId: rawPayload.id || `EVT-MOCK-${Date.now()}`,
      userId: rawPayload.userId || 'USR-MOCK-001',
      transactionId: rawPayload.transactionId || `TXN-MOCK-${Date.now()}`,
      timestamp: rawPayload.timestamp ? new Date(rawPayload.timestamp) : new Date(),
      amount: Number(rawPayload.amount || 1000),
      currency: rawPayload.currency || 'INR',
      paymentMethod: rawPayload.paymentMethod || 'UPI',
      transactionStatus: rawPayload.status || 'COMPLETED',
      accountAgeDays: Number(rawPayload.accountAgeDays || 60),
      deviceId: rawPayload.deviceId || 'DEV-MOCK-01',
      ipHash: rawPayload.ipHash || 'IP-MOCK-01',
      location: rawPayload.location || 'Mumbai, IN',
      loginAttempts24h: 1,
      failedLogins24h: 0,
      deviceChanges7d: 0,
      paymentMethodChanges7d: 0,
      profileChanges24h: 0,
      transactions24h: 2,
      averageTransactionAmount: 800,
      amountDeviation: 200,
      sharedDeviceCount: 1,
      sharedIpCount: 1,
      velocityScore: 0.1,
      source: 'api',
      synthetic: true
    };
  }
}

module.exports = MockPaymentEventProvider;
