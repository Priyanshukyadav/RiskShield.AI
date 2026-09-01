const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { processEvent } = require('../services/riskEngine');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const DEMO_SCENARIOS = {
  1: {
    name: 'NORMAL_UPI_PAYMENT',
    description: 'Standard UPI payment by established user on primary device.',
    template: {
      userId: 'USR-NORMAL-01',
      amount: 450,
      currency: 'INR',
      paymentMethod: 'UPI',
      accountAgeDays: 180,
      deviceId: 'DEV-PRIMARY-01',
      ipHash: 'IP-HOME-MUMBAI',
      location: 'Mumbai, IN',
      loginAttempts24h: 1,
      failedLogins24h: 0,
      deviceChanges7d: 0,
      paymentMethodChanges7d: 0,
      profileChanges24h: 0,
      transactions24h: 2,
      averageTransactionAmount: 400,
      amountDeviation: 50,
      sharedDeviceCount: 1,
      sharedIpCount: 1,
      velocityScore: 0.1,
      source: 'simulator',
      synthetic: true
    }
  },
  2: {
    name: 'CREDENTIAL_STUFFING_ATTEMPT',
    description: 'Multiple failed login attempts followed by low-value attempt.',
    template: {
      userId: 'USR-VICTIM-02',
      amount: 1200,
      currency: 'INR',
      paymentMethod: 'CARD',
      accountAgeDays: 90,
      deviceId: 'DEV-UNKNOWN-99',
      ipHash: 'IP-PROXY-ATTACK',
      location: 'Delhi, IN',
      loginAttempts24h: 12,
      failedLogins24h: 8,
      deviceChanges7d: 3,
      paymentMethodChanges7d: 1,
      profileChanges24h: 0,
      transactions24h: 1,
      averageTransactionAmount: 500,
      amountDeviation: 700,
      sharedDeviceCount: 4,
      sharedIpCount: 8,
      velocityScore: 0.45,
      source: 'simulator',
      synthetic: true
    }
  },
  3: {
    name: 'ACCOUNT_TAKEOVER_AND_DRAIN',
    description: 'New device login, profile password change, high-value transfer.',
    template: {
      userId: 'USR-CRITICAL-03',
      amount: 85000,
      currency: 'INR',
      paymentMethod: 'NET_BANKING',
      accountAgeDays: 365,
      deviceId: 'DEV-SUSPICIOUS-X',
      ipHash: 'IP-ANONYMOUS-VPN',
      location: 'Bangalore, IN',
      loginAttempts24h: 5,
      failedLogins24h: 4,
      deviceChanges7d: 4,
      paymentMethodChanges7d: 2,
      profileChanges24h: 2,
      transactions24h: 8,
      averageTransactionAmount: 2000,
      amountDeviation: 83000,
      sharedDeviceCount: 5,
      sharedIpCount: 10,
      velocityScore: 0.92,
      source: 'simulator',
      synthetic: true
    }
  },
  4: {
    name: 'IMPOSSIBLE_TRAVEL_VELOCITY',
    description: 'Rapid transactions from disparate geographic locations & shared IPs.',
    template: {
      userId: 'USR-TRAVEL-04',
      amount: 15000,
      currency: 'INR',
      paymentMethod: 'UPI',
      accountAgeDays: 45,
      deviceId: 'DEV-SHARED-04',
      ipHash: 'IP-TOR-EXIT-NODE',
      location: 'Kolkata, IN',
      loginAttempts24h: 4,
      failedLogins24h: 2,
      deviceChanges7d: 2,
      paymentMethodChanges7d: 1,
      profileChanges24h: 0,
      transactions24h: 15,
      averageTransactionAmount: 1200,
      amountDeviation: 13800,
      sharedDeviceCount: 6,
      sharedIpCount: 12,
      velocityScore: 0.88,
      source: 'simulator',
      synthetic: true
    }
  },
  5: {
    name: 'NEW_ACCOUNT_HIGH_VALUE_BURST',
    description: 'Account created 2 days ago executing high-value transfer.',
    template: {
      userId: 'USR-NEWBIE-05',
      amount: 45000,
      currency: 'INR',
      paymentMethod: 'UPI',
      accountAgeDays: 2,
      deviceId: 'DEV-NEW-05',
      ipHash: 'IP-RESIDENTIAL-NEW',
      location: 'Hyderabad, IN',
      loginAttempts24h: 2,
      failedLogins24h: 0,
      deviceChanges7d: 1,
      paymentMethodChanges7d: 1,
      profileChanges24h: 1,
      transactions24h: 5,
      averageTransactionAmount: 5000,
      amountDeviation: 40000,
      sharedDeviceCount: 1,
      sharedIpCount: 2,
      velocityScore: 0.75,
      source: 'simulator',
      synthetic: true
    }
  },
  6: {
    name: 'RATIONAL_CARD_TESTING_PATTERN',
    description: 'Multiple sequential micro-transactions to test stolen card validity.',
    template: {
      userId: 'USR-CARDTEST-06',
      amount: 10,
      currency: 'INR',
      paymentMethod: 'CARD',
      accountAgeDays: 15,
      deviceId: 'DEV-TESTBOT-06',
      ipHash: 'IP-DATACENTER-BOT',
      location: 'Chennai, IN',
      loginAttempts24h: 8,
      failedLogins24h: 3,
      deviceChanges7d: 3,
      paymentMethodChanges7d: 4,
      profileChanges24h: 0,
      transactions24h: 25,
      averageTransactionAmount: 15,
      amountDeviation: 5,
      sharedDeviceCount: 8,
      sharedIpCount: 15,
      velocityScore: 0.95,
      source: 'simulator',
      synthetic: true
    }
  }
};

// POST /api/simulator/events - Batch simulator
router.post('/events', authenticate, async (req, res, next) => {
  try {
    const count = Math.min(20, Math.max(1, parseInt(req.body.count || 1, 10)));
    const results = [];

    for (let i = 0; i < count; i++) {
      const isSuspicious = Math.random() < 0.3;
      const eventData = {
        userId: `USR-SIM-${Math.floor(100 + Math.random() * 900)}`,
        amount: isSuspicious ? Math.floor(10000 + Math.random() * 50000) : Math.floor(100 + Math.random() * 1000),
        currency: 'INR',
        paymentMethod: ['UPI', 'CARD', 'NET_BANKING'][Math.floor(Math.random() * 3)],
        accountAgeDays: isSuspicious ? Math.floor(Math.random() * 10) : Math.floor(30 + Math.random() * 300),
        deviceId: `DEV-SIM-${Math.floor(Math.random() * 5)}`,
        ipHash: `IP-SIM-${Math.floor(Math.random() * 5)}`,
        location: 'Mumbai, IN',
        loginAttempts24h: isSuspicious ? Math.floor(4 + Math.random() * 6) : 1,
        failedLogins24h: isSuspicious ? Math.floor(2 + Math.random() * 4) : 0,
        deviceChanges7d: isSuspicious ? 3 : 0,
        paymentMethodChanges7d: isSuspicious ? 2 : 0,
        profileChanges24h: 0,
        transactions24h: isSuspicious ? Math.floor(10 + Math.random() * 15) : 2,
        averageTransactionAmount: 500,
        amountDeviation: isSuspicious ? 15000 : 50,
        sharedDeviceCount: isSuspicious ? 4 : 1,
        sharedIpCount: isSuspicious ? 6 : 1,
        velocityScore: isSuspicious ? 0.85 : 0.15,
        source: 'simulator',
        synthetic: true
      };

      const result = await processEvent(eventData);
      results.push(result);
    }

    res.status(201).json({
      message: `Simulated ${count} events successfully`,
      results
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/simulator/scenarios - Trigger predefined scenario
router.post('/scenarios', authenticate, async (req, res, next) => {
  try {
    const scenarioId = parseInt(req.body.scenario, 10);
    if (!scenarioId || !DEMO_SCENARIOS[scenarioId]) {
      return res.status(400).json({
        error: {
          message: 'Invalid scenario ID. Must be an integer between 1 and 6.',
          status: 400
        }
      });
    }

    const scenarioMeta = DEMO_SCENARIOS[scenarioId];
    const eventPayload = {
      ...scenarioMeta.template,
      eventId: `EVT-SIM-SCENARIO-${scenarioId}-${uuidv4().split('-')[0].toUpperCase()}`,
      transactionId: `TXN-SIM-SCENARIO-${scenarioId}-${uuidv4().split('-')[0].toUpperCase()}`
    };

    const result = await processEvent(eventPayload);

    res.status(201).json({
      scenario: scenarioMeta,
      event: result.event,
      riskAssessment: result.riskAssessment,
      investigation: result.investigation,
      policyResult: result.policyResult,
      incident: result.incident,
      auditLog: result.auditLog
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
