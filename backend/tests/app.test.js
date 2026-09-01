const request = require('supertest');
const app = require('../src/app');

describe('Express Application Foundation', () => {
  it('GET / should return application status info', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('RiskShield AI');
    expect(res.body.status).toBe('running');
  });

  it('GET /unknown-route should return 404 Not Found JSON error', async () => {
    const res = await request(app).get('/unknown-route-xyz');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.message).toContain('Not Found');
  });
});
