const { extractFeatures } = require('../src/services/featureExtractor');
const { predictRisk } = require('../src/services/mlClient');
const { evaluatePolicy } = require('../src/services/policyEngine');

describe('Risk Assessment & Feature Extraction', () => {
  it('should extract correct feature vector and contributing signals', () => {
    const rawEvent = {
      amount: 15000,
      averageTransactionAmount: 1000,
      amountDeviation: 14000,
      failedLogins24h: 4,
      deviceChanges7d: 2,
      sharedDeviceCount: 3,
      sharedIpCount: 5,
      velocityScore: 0.85,
      accountAgeDays: 3
    };

    const { featureVector, contributingSignals } = extractFeatures(rawEvent);

    expect(featureVector.amount).toBe(15000);
    expect(featureVector.failed_logins_24h).toBe(4);
    expect(contributingSignals).toContain('MULTIPLE_FAILED_LOGINS');
    expect(contributingSignals).toContain('HIGH_AMOUNT_DEVIATION');
    expect(contributingSignals).toContain('FREQUENT_DEVICE_CHANGES');
    expect(contributingSignals).toContain('SHARED_DEVICE_CLUSTER');
    expect(contributingSignals).toContain('SHARED_IP_CLUSTER');
    expect(contributingSignals).toContain('HIGH_TRANSACTION_VELOCITY');
    expect(contributingSignals).toContain('NEW_ACCOUNT_HIGH_VALUE');
  });

  it('should compute risk score using rule-based fallback when ML service is offline', async () => {
    const featureVector = {
      amount: 20000,
      account_age_days: 2,
      failed_logins_24h: 5,
      device_changes_7d: 3,
      shared_device_count: 4,
      shared_ip_count: 5,
      velocity_score: 0.9,
      average_transaction_amount: 1000,
      amount_deviation: 19000
    };

    const result = await predictRisk(featureVector, ['HIGH_VELOCITY']);

    expect(result.riskScore).toBeGreaterThanOrEqual(70);
    expect(result.riskLevel).toBe('HIGH');
    expect(result.isFallback).toBe(true);
  });
});
