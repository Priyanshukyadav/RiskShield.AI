const DeterministicFallbackProvider = require('../src/providers/fallbackProvider');
const { runInvestigation } = require('../src/services/aiInvestigator');

describe('AI Investigator', () => {
  it('should generate structured explanation using DeterministicFallbackProvider', async () => {
    const fallbackProvider = new DeterministicFallbackProvider();
    const event = { eventId: 'EVT-TEST-001', userId: 'USR-01', amount: 5000 };
    const riskAssessment = { riskScore: 85, riskLevel: 'HIGH', contributingSignals: ['MULTIPLE_FAILED_LOGINS'] };

    const result = await fallbackProvider.investigate(event, riskAssessment);

    expect(result.provider).toBe('deterministic_fallback');
    expect(result.riskLevel).toBe('HIGH');
    expect(result.confidence).toBeGreaterThan(0.5);
    expect(result.recommendedAction).toBe('MANUAL_REVIEW');
    expect(result.keySignals).toContain('MULTIPLE_FAILED_LOGINS');
    expect(typeof result.latencyMs).toBe('number');
  });

  it('should execute runInvestigation without throwing errors', async () => {
    const event = { eventId: 'EVT-TEST-002', userId: 'USR-02', amount: 100 };
    const riskAssessment = { riskScore: 15, riskLevel: 'LOW', contributingSignals: [] };

    const result = await runInvestigation(event, riskAssessment);

    expect(result.investigationId).toBeDefined();
    expect(result.investigationId).toMatch(/^INV-/);
    expect(result.summary).toBeDefined();
    expect(result.recommendedAction).toBe('ALLOW');
  });
});
