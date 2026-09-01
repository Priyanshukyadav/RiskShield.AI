const { evaluatePolicy } = require('../src/services/policyEngine');

describe('Deterministic Policy Engine', () => {
  it('should return ALLOW for LOW risk level (<40)', () => {
    const riskAssessment = { riskScore: 20, riskLevel: 'LOW' };
    const policy = evaluatePolicy(riskAssessment);

    expect(policy.policyDecision).toBe('ALLOW');
    expect(policy.matchedRule).toBe('RULE_LOW_RISK_AUTO_ALLOW');
    expect(policy.policyVersion).toBe('v1.0.0');
  });

  it('should return ADDITIONAL_VERIFICATION for MEDIUM risk level (40-69)', () => {
    const riskAssessment = { riskScore: 55, riskLevel: 'MEDIUM' };
    const policy = evaluatePolicy(riskAssessment);

    expect(policy.policyDecision).toBe('ADDITIONAL_VERIFICATION');
    expect(policy.matchedRule).toBe('RULE_MEDIUM_RISK_STEP_UP_VERIFY');
  });

  it('should return MANUAL_REVIEW for HIGH risk level (>=70)', () => {
    const riskAssessment = { riskScore: 88, riskLevel: 'HIGH' };
    const policy = evaluatePolicy(riskAssessment);

    expect(policy.policyDecision).toBe('MANUAL_REVIEW');
    expect(policy.matchedRule).toBe('RULE_HIGH_RISK_MANUAL_REVIEW');
  });
});
