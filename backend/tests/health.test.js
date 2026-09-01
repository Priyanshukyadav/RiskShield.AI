const request = require('supertest');
const app = require('../src/app');

describe('Health & Readiness Endpoints', () => {
  it('GET /health should return 200 OK with status and timestamp', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.timestamp).toBeDefined();
  });

  it('GET /ready should return readiness breakdown', async () => {
    const res = await request(app).get('/ready');
    // Since MongoDB and ML Service may be offline in test environment, status will be 503 or 200 depending on connectivity
    expect([200, 503]).toContain(res.status);
    expect(res.body.database).toBeDefined();
    expect(res.body.mlService).toBeDefined();
    expect(res.body.timestamp).toBeDefined();
  });
});
