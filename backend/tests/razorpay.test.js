const request = require('supertest');
const app = require('../src/app');
const RazorpayPaymentEventProvider = require('../src/providers/razorpayPaymentProvider');
const { generateToken } = require('../src/utils/auth');

describe('Razorpay Provider & Route Integration Tests', () => {
  const token = generateToken({ userId: 'USR-TEST-ANALYST', email: 'analyst@riskshield.ai', role: 'analyst' });
  const provider = new RazorpayPaymentEventProvider();

  describe('RazorpayPaymentEventProvider Unit Logic', () => {
    it('should correctly transform a raw Razorpay webhook payload', () => {
      const rawPayload = {
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_test_9999',
              amount: 500000, // ₹5,000.00
              currency: 'INR',
              status: 'captured',
              method: 'upi',
              contact: '9988776655',
              notes: {
                userId: 'USR-RZP-TEST-1',
                deviceId: 'DEV-TEST-PHONE',
                velocityScore: 0.1
              }
            }
          }
        }
      };

      const event = provider.transformEvent(rawPayload);
      expect(event.eventId).toBe('EVT-RZP-pay_test_9999');
      expect(event.userId).toBe('USR-RZP-TEST-1');
      expect(event.amount).toBe(5000);
      expect(event.paymentMethod).toBe('UPI');
      expect(event.transactionStatus).toBe('COMPLETED');
      expect(event.source).toBe('razorpay');
    });

    it('should safely verify valid HMAC webhook signatures', () => {
      const secret = 'test_secret_key_123';
      const body = JSON.stringify({ event: 'payment.captured', test: true });
      const crypto = require('crypto');
      const validSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');

      expect(provider.verifyWebhookSignature(body, validSignature, secret)).toBe(true);
      expect(provider.verifyWebhookSignature(body, 'invalid_signature_hex_1234567890abcdef1234567890abcdef1234567890abcdef', secret)).toBe(false);
    });
  });

  describe('Razorpay API Endpoints', () => {
    it('GET /api/razorpay/config returns configuration info', async () => {
      const res = await request(app).get('/api/razorpay/config');
      expect(res.status).toBe(200);
      expect(res.body.webhookEnabled).toBe(true);
      expect(res.body.keyId).toBeDefined();
    });

    it('POST /api/razorpay/create-order creates order successfully', async () => {
      const res = await request(app)
        .post('/api/razorpay/create-order')
        .set('Authorization', `Bearer ${token}`)
        .send({ amount: 1500, currency: 'INR' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.order).toBeDefined();
      expect(res.body.order.amount).toBe(150000);
    });

    it('POST /api/razorpay/simulate-webhook (legitimate) processes through pipeline to ALLOW', async () => {
      const res = await request(app)
        .post('/api/razorpay/simulate-webhook')
        .set('Authorization', `Bearer ${token}`)
        .send({ scenario: 'legitimate' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.policyResult.policyDecision).toBe('ALLOW');
      expect(res.body.riskAssessment.riskScore).toBeLessThan(40);
    });

    it('POST /api/razorpay/simulate-webhook (high_velocity_fraud) triggers risk pipeline incident', async () => {
      const res = await request(app)
        .post('/api/razorpay/simulate-webhook')
        .set('Authorization', `Bearer ${token}`)
        .send({ scenario: 'high_velocity_fraud' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.riskAssessment.riskLevel).toBe('HIGH');
      expect(res.body.incident).toBeDefined();
      expect(res.body.incident.incidentId).toMatch(/^INC-/);
    });

    it('POST /api/razorpay/verify-payment verifies and processes payment', async () => {
      const res = await request(app)
        .post('/api/razorpay/verify-payment')
        .set('Authorization', `Bearer ${token}`)
        .send({
          razorpay_order_id: 'order_test_101',
          razorpay_payment_id: 'pay_test_202',
          paymentDetails: {
            amount: 2999,
            userId: 'USR-CHECKOUT-TEST'
          }
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.event.userId).toBe('USR-CHECKOUT-TEST');
      expect(res.body.event.amount).toBe(2999);
    });
  });
});
