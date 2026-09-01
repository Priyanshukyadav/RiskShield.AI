const {
  User,
  Event,
  RiskAssessment,
  Investigation,
  Incident,
  Review,
  AuditLog,
  ModelEvaluation
} = require('../src/models');

describe('Mongoose Models Schema Validation', () => {
  describe('User Model', () => {
    it('should validate a valid User document', () => {
      const user = new User({
        userId: 'USR-12345678',
        email: 'test@example.com',
        passwordHash: '$2a$10$hash',
        role: 'analyst'
      });
      const err = user.validateSync();
      expect(err).toBeUndefined();
    });

    it('should fail validation if required fields are missing', () => {
      const user = new User({});
      const err = user.validateSync();
      expect(err).toBeDefined();
      expect(err.errors.userId).toBeDefined();
      expect(err.errors.email).toBeDefined();
      expect(err.errors.passwordHash).toBeDefined();
    });

    it('should fail validation for invalid role', () => {
      const user = new User({
        userId: 'USR-12345678',
        email: 'test@example.com',
        passwordHash: '$2a$10$hash',
        role: 'superadmin'
      });
      const err = user.validateSync();
      expect(err).toBeDefined();
      expect(err.errors.role).toBeDefined();
    });
  });

  describe('Event Model', () => {
    it('should validate a valid Event document', () => {
      const event = new Event({
        eventId: 'EVT-0001',
        userId: 'USR-001',
        transactionId: 'TXN-001',
        timestamp: new Date(),
        amount: 150.5,
        currency: 'INR',
        paymentMethod: 'UPI',
        transactionStatus: 'COMPLETED',
        accountAgeDays: 30,
        deviceId: 'DEV-001',
        ipHash: 'hash123',
        location: 'Mumbai, IN',
        loginAttempts24h: 1,
        failedLogins24h: 0,
        deviceChanges7d: 0,
        paymentMethodChanges7d: 0,
        profileChanges24h: 0,
        transactions24h: 2,
        averageTransactionAmount: 100,
        amountDeviation: 50.5,
        sharedDeviceCount: 1,
        sharedIpCount: 1,
        velocityScore: 0.1
      });
      const err = event.validateSync();
      expect(err).toBeUndefined();
    });

    it('should fail validation if required fields are missing', () => {
      const event = new Event({});
      const err = event.validateSync();
      expect(err).toBeDefined();
      expect(err.errors.eventId).toBeDefined();
      expect(err.errors.amount).toBeDefined();
    });
  });

  describe('RiskAssessment Model', () => {
    it('should validate a valid RiskAssessment document', () => {
      const ra = new RiskAssessment({
        eventId: 'EVT-0001',
        riskScore: 78.5,
        riskLevel: 'HIGH',
        contributingSignals: ['HIGH_VELOCITY'],
        modelVersion: 'v1.0.0'
      });
      const err = ra.validateSync();
      expect(err).toBeUndefined();
    });

    it('should fail validation for riskScore outside 0-100 range', () => {
      const ra = new RiskAssessment({
        eventId: 'EVT-0001',
        riskScore: 150,
        riskLevel: 'HIGH',
        modelVersion: 'v1.0.0'
      });
      const err = ra.validateSync();
      expect(err).toBeDefined();
      expect(err.errors.riskScore).toBeDefined();
    });
  });

  describe('Investigation Model', () => {
    it('should validate a valid Investigation document', () => {
      const inv = new Investigation({
        investigationId: 'INV-001',
        eventId: 'EVT-001',
        provider: 'deterministic_fallback',
        summary: 'Suspicious transaction velocity detected.',
        riskLevel: 'HIGH',
        confidence: 0.85,
        keySignals: ['HIGH_VELOCITY'],
        possibleScenario: 'Account Takeover',
        recommendedAction: 'MANUAL_REVIEW',
        reasoning: 'Velocity exceeds historical average by 500%.',
        latencyMs: 120
      });
      const err = inv.validateSync();
      expect(err).toBeUndefined();
    });
  });

  describe('Incident Model', () => {
    it('should validate a valid Incident document', () => {
      const inc = new Incident({
        incidentId: 'INC-001',
        eventId: 'EVT-001',
        userId: 'USR-001',
        riskScore: 85,
        riskLevel: 'HIGH',
        policyDecision: 'MANUAL_REVIEW',
        policyVersion: '1.0.0',
        matchedRule: 'HIGH_RISK_MANUAL_REVIEW'
      });
      const err = inc.validateSync();
      expect(err).toBeUndefined();
    });
  });

  describe('Review Model', () => {
    it('should validate a valid Review document', () => {
      const rev = new Review({
        incidentId: 'INC-001',
        reviewer: 'USR-ANALYST-1',
        decision: 'approved',
        reason: 'Confirmed legitimate purchase by user.'
      });
      const err = rev.validateSync();
      expect(err).toBeUndefined();
    });
  });

  describe('AuditLog Model', () => {
    it('should validate a valid AuditLog document', () => {
      const audit = new AuditLog({
        auditId: 'AUD-001',
        eventId: 'EVT-001',
        riskScore: 85,
        riskLevel: 'HIGH',
        modelVersion: 'v1.0.0',
        policyVersion: '1.0.0',
        recommendedAction: 'MANUAL_REVIEW'
      });
      const err = audit.validateSync();
      expect(err).toBeUndefined();
    });
  });

  describe('ModelEvaluation Model', () => {
    it('should validate a valid ModelEvaluation document', () => {
      const me = new ModelEvaluation({
        modelVersion: 'v1.0.0',
        datasetVersion: 'v1',
        featureVersion: 'v1',
        randomSeed: 42,
        accuracy: 0.95,
        precision: 0.92,
        recall: 0.90,
        f1Score: 0.91,
        falsePositiveRate: 0.05,
        falseNegativeRate: 0.10,
        confusionMatrix: { tp: 90, fp: 5, tn: 895, fn: 10 },
        falsePositiveCost: 10,
        falseNegativeCost: 100,
        totalRiskCost: 1050,
        costConfig: { falsePositiveCost: 10, falseNegativeCost: 100 }
      });
      const err = me.validateSync();
      expect(err).toBeUndefined();
    });
  });
});
