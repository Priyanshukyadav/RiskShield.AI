const request = require('supertest');
const app = require('../src/app');
const { generateToken } = require('../src/utils/auth');

describe('Event Simulator & Predefined Scenarios Integration', () => {
  const token = generateToken({ userId: 'USR-TEST-ANALYST', email: 'analyst@riskshield.ai', role: 'analyst' });

  it('POST /api/simulator/scenarios with scenario 1 (NORMAL_UPI_PAYMENT) should auto-allow', async () => {
    const res = await request(app)
      .post('/api/simulator/scenarios')
      .set('Authorization', `Bearer ${token}`)
      .send({ scenario: 1 });

    expect(res.status).toBe(201);
    expect(res.body.scenario.name).toBe('NORMAL_UPI_PAYMENT');
    expect(res.body.policyResult.policyDecision).toBe('ALLOW');
  });

  it('POST /api/simulator/scenarios with scenario 3 (ACCOUNT_TAKEOVER_AND_DRAIN) should trigger MANUAL_REVIEW and create incident', async () => {
    const res = await request(app)
      .post('/api/simulator/scenarios')
      .set('Authorization', `Bearer ${token}`)
      .send({ scenario: 3 });

    expect(res.status).toBe(201);
    expect(res.body.scenario.name).toBe('ACCOUNT_TAKEOVER_AND_DRAIN');
    expect(res.body.riskAssessment.riskLevel).toBe('HIGH');
    expect(res.body.policyResult.policyDecision).toBe('MANUAL_REVIEW');
    expect(res.body.incident).toBeDefined();
    expect(res.body.incident.incidentId).toMatch(/^INC-/);
  });
});
