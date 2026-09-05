const express = require('express');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const config = require('../config');
const RazorpayPaymentEventProvider = require('../providers/razorpayPaymentProvider');
const { processEvent } = require('../services/riskEngine');
const logger = require('../utils/logger');

const router = express.Router();
const rzpProvider = new RazorpayPaymentEventProvider();

let razorpayInstance = null;
if (config.razorpay.keyId && config.razorpay.keySecret) {
  try {
    razorpayInstance = new Razorpay({
      key_id: config.razorpay.keyId,
      key_secret: config.razorpay.keySecret
    });
  } catch (err) {
    logger.warn(`Razorpay SDK initialization notice: ${err.message}`);
  }
}

// GET /api/razorpay/config - Return Razorpay public configuration
router.get('/config', (req, res) => {
  res.json({
    keyId: config.razorpay.keyId || 'rzp_test_RiskShieldDemoKey',
    isLiveCredentials: Boolean(config.razorpay.keyId && config.razorpay.keySecret),
    webhookEnabled: true
  });
});

// POST /api/razorpay/create-order - Create Razorpay payment order
router.post('/create-order', async (req, res, next) => {
  try {
    const { amount = 4999, currency = 'INR', notes = {} } = req.body;
    const amountInPaisa = Math.round(amount * 100);

    if (razorpayInstance) {
      const order = await razorpayInstance.orders.create({
        amount: amountInPaisa,
        currency,
        receipt: `rcpt_${Date.now()}`,
        notes: {
          ...notes,
          platform: 'RiskShield.AI'
        }
      });
      return res.json({ success: true, order, isMock: false });
    }

    // Mock order response when no Razorpay API keys are configured
    const mockOrder = {
      id: `order_mock_${Date.now()}`,
      entity: 'order',
      amount: amountInPaisa,
      amount_paid: 0,
      amount_due: amountInPaisa,
      currency,
      receipt: `rcpt_mock_${Date.now()}`,
      status: 'created',
      attempts: 0,
      notes: {
        ...notes,
        platform: 'RiskShield.AI (Simulated)'
      },
      created_at: Math.floor(Date.now() / 1000)
    };

    res.json({ success: true, order: mockOrder, isMock: true });
  } catch (err) {
    logger.error(`Error creating Razorpay order: ${err.message}`);
    next(err);
  }
});

// POST /api/razorpay/verify-payment - Verify checkout signature and process through risk pipeline
router.post('/verify-payment', async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      paymentDetails = {}
    } = req.body;

    let isValid = true;
    if (razorpayInstance && config.razorpay.keySecret && razorpay_signature) {
      const body = razorpay_order_id + '|' + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', config.razorpay.keySecret)
        .update(body.toString())
        .digest('hex');

      isValid = expectedSignature === razorpay_signature;
    }

    if (!isValid) {
      return res.status(400).json({ error: { message: 'Invalid payment signature', status: 400 } });
    }

    // Map payment event into RiskShield event structure
    const rawRazorpayPayload = {
      id: razorpay_payment_id || `pay_sim_${Date.now()}`,
      order_id: razorpay_order_id,
      amount: (paymentDetails.amount || 4999) * 100,
      currency: paymentDetails.currency || 'INR',
      status: paymentDetails.status || 'captured',
      method: paymentDetails.method || 'card',
      contact: paymentDetails.contact || '9876543210',
      ip: paymentDetails.ip || '103.21.244.0',
      created_at: Math.floor(Date.now() / 1000),
      notes: {
        userId: paymentDetails.userId || 'USR-RZP-CHECKOUT-88',
        deviceId: paymentDetails.deviceId || 'DEV-RZP-CHROME-WIN',
        location: paymentDetails.location || 'Mumbai, IN',
        ...paymentDetails.notes
      }
    };

    const transformedEvent = rzpProvider.transformEvent(rawRazorpayPayload);
    const pipelineResult = await processEvent(transformedEvent);

    res.json({
      success: true,
      verified: true,
      event: pipelineResult.event,
      riskAssessment: pipelineResult.riskAssessment,
      policyResult: pipelineResult.policyResult,
      incident: pipelineResult.incident,
      investigation: pipelineResult.investigation
    });
  } catch (err) {
    logger.error(`Error verifying Razorpay payment: ${err.message}`);
    next(err);
  }
});

// POST /api/razorpay/webhook - Receive Razorpay Webhooks
router.post('/webhook', async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    
    if (config.razorpay.webhookSecret && signature) {
      const isValid = rzpProvider.verifyWebhookSignature(req.body, signature, config.razorpay.webhookSecret);
      if (!isValid) {
        logger.warn('Received Razorpay webhook with invalid signature');
        return res.status(400).json({ status: 'error', message: 'Invalid webhook signature' });
      }
    }

    const transformedEvent = rzpProvider.transformEvent(req.body);
    const pipelineResult = await processEvent(transformedEvent);

    logger.info(`Processed Razorpay webhook: ${transformedEvent.eventId} (Score: ${pipelineResult.riskAssessment.riskScore}, Policy: ${pipelineResult.policyResult.policyDecision})`);

    res.json({
      status: 'ok',
      eventId: pipelineResult.event.eventId,
      riskScore: pipelineResult.riskAssessment.riskScore,
      policyDecision: pipelineResult.policyResult.policyDecision
    });
  } catch (err) {
    logger.error(`Razorpay webhook error: ${err.message}`);
    next(err);
  }
});

// POST /api/razorpay/simulate-webhook - Trigger authentic Razorpay webhook scenarios
router.post('/simulate-webhook', async (req, res, next) => {
  try {
    const { scenario = 'legitimate', customNotes = {} } = req.body;

    const basePaymentId = `pay_rzp_sim_${Date.now()}`;
    let mockPayload = {};

    switch (scenario) {
      case 'legitimate':
        mockPayload = {
          event: 'payment.captured',
          payload: {
            payment: {
              entity: {
                id: basePaymentId,
                amount: 249900, // ₹2,499.00
                currency: 'INR',
                status: 'captured',
                method: 'upi',
                contact: '+919876543210',
                ip: '103.22.180.15',
                created_at: Math.floor(Date.now() / 1000),
                notes: {
                  userId: 'USR-RZP-LEGIT-001',
                  deviceId: 'DEV-RZP-IPHONE-14',
                  ipHash: '103.22.180.15',
                  location: 'Bengaluru, IN',
                  accountAgeDays: 180,
                  loginAttempts24h: 1,
                  failedLogins24h: 0,
                  velocityScore: 0.05,
                  sharedDeviceCount: 1,
                  sharedIpCount: 1,
                  ...customNotes
                }
              }
            }
          }
        };
        break;

      case 'high_amount_anomaly':
        mockPayload = {
          event: 'payment.captured',
          payload: {
            payment: {
              entity: {
                id: basePaymentId,
                amount: 19999900, // ₹199,999.00
                currency: 'INR',
                status: 'captured',
                method: 'card',
                contact: '+919123456789',
                ip: '45.118.15.22',
                created_at: Math.floor(Date.now() / 1000),
                notes: {
                  userId: 'USR-RZP-WHALE-909',
                  deviceId: 'DEV-RZP-MACBOOK-PRO',
                  ipHash: '45.118.15.22',
                  location: 'Delhi, IN',
                  accountAgeDays: 12,
                  averageTransactionAmount: 2500,
                  amountDeviation: 78.9,
                  transactions24h: 4,
                  velocityScore: 0.65,
                  sharedDeviceCount: 1,
                  sharedIpCount: 2,
                  ...customNotes
                }
              }
            }
          }
        };
        break;

      case 'high_velocity_fraud':
        mockPayload = {
          event: 'payment.captured',
          payload: {
            payment: {
              entity: {
                id: basePaymentId,
                amount: 450000, // ₹4,500.00
                currency: 'INR',
                status: 'captured',
                method: 'card',
                contact: '+919988776655',
                ip: '185.220.101.5',
                created_at: Math.floor(Date.now() / 1000),
                notes: {
                  userId: 'USR-RZP-VELOCITY-666',
                  deviceId: 'DEV-RZP-EMULATOR-X',
                  ipHash: '185.220.101.5',
                  location: 'Unknown VPN/Proxy',
                  accountAgeDays: 2,
                  loginAttempts24h: 14,
                  failedLogins24h: 6,
                  transactions24h: 22,
                  velocityScore: 0.94,
                  deviceChanges7d: 5,
                  sharedDeviceCount: 4,
                  sharedIpCount: 9,
                  ...customNotes
                }
              }
            }
          }
        };
        break;

      case 'shared_device_botnet':
        mockPayload = {
          event: 'payment.captured',
          payload: {
            payment: {
              entity: {
                id: basePaymentId,
                amount: 899000, // ₹8,990.00
                currency: 'INR',
                status: 'captured',
                method: 'netbanking',
                contact: '+919000011111',
                ip: '103.15.201.88',
                created_at: Math.floor(Date.now() / 1000),
                notes: {
                  userId: 'USR-RZP-BOT-771',
                  deviceId: 'DEV-RZP-SHARED-FINGERPRINT-99',
                  ipHash: '103.15.201.88',
                  location: 'Mumbai, IN',
                  accountAgeDays: 5,
                  sharedDeviceCount: 12,
                  sharedIpCount: 18,
                  profileChanges24h: 3,
                  paymentMethodChanges7d: 4,
                  velocityScore: 0.88,
                  ...customNotes
                }
              }
            }
          }
        };
        break;

      case 'failed_payment_attack':
        mockPayload = {
          event: 'payment.failed',
          payload: {
            payment: {
              entity: {
                id: basePaymentId,
                amount: 1500000, // ₹15,000.00
                currency: 'INR',
                status: 'failed',
                method: 'card',
                contact: '+919777788888',
                ip: '194.26.29.110',
                created_at: Math.floor(Date.now() / 1000),
                notes: {
                  userId: 'USR-RZP-ATTACKER-303',
                  deviceId: 'DEV-RZP-UNKNOWN-AGENT',
                  ipHash: '194.26.29.110',
                  location: 'Tor Exit Node',
                  accountAgeDays: 1,
                  loginAttempts24h: 9,
                  failedLogins24h: 8,
                  transactions24h: 10,
                  velocityScore: 0.98,
                  sharedDeviceCount: 6,
                  sharedIpCount: 15,
                  ...customNotes
                }
              }
            }
          }
        };
        break;

      default:
        return res.status(400).json({ error: { message: `Unknown scenario: ${scenario}`, status: 400 } });
    }

    const transformedEvent = rzpProvider.transformEvent(mockPayload);
    const pipelineResult = await processEvent(transformedEvent);

    res.json({
      success: true,
      scenario,
      razorpayPayload: mockPayload,
      transformedEvent,
      riskAssessment: pipelineResult.riskAssessment,
      policyResult: pipelineResult.policyResult,
      incident: pipelineResult.incident,
      investigation: pipelineResult.investigation
    });
  } catch (err) {
    logger.error(`Error simulating Razorpay webhook: ${err.message}`);
    next(err);
  }
});

module.exports = router;
