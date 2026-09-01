const request = require('supertest');
const app = require('../src/app');
const { generateToken, verifyToken } = require('../src/utils/auth');
const { authenticate, authorize } = require('../src/middleware/auth');

describe('Authentication Module & Middleware', () => {
  const dummyUser = {
    userId: 'USR-TEST1234',
    email: 'analyst@riskshield.ai',
    role: 'analyst'
  };

  describe('JWT Utilities', () => {
    it('should generate a valid JWT token and verify it correctly', () => {
      const token = generateToken(dummyUser);
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(10);

      const decoded = verifyToken(token);
      expect(decoded.userId).toBe(dummyUser.userId);
      expect(decoded.email).toBe(dummyUser.email);
      expect(decoded.role).toBe(dummyUser.role);
    });

    it('should throw error for an invalid JWT token', () => {
      expect(() => verifyToken('invalid.token.string')).toThrow();
    });
  });

  describe('Auth Middleware (Unit)', () => {
    it('should pass authentication with valid Bearer token', () => {
      const token = generateToken(dummyUser);
      const req = {
        headers: { authorization: `Bearer ${token}` }
      };
      const res = {};
      const next = jest.fn();

      authenticate(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(req.user).toBeDefined();
      expect(req.user.userId).toBe(dummyUser.userId);
    });

    it('should return 401 when Authorization header is missing', () => {
      const req = { headers: {} };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();

      authenticate(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        error: expect.objectContaining({ status: 401 })
      }));
    });

    it('should pass authorization for allowed role', () => {
      const req = { user: { role: 'admin' } };
      const res = {};
      const next = jest.fn();

      const middleware = authorize(['admin', 'analyst']);
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    it('should deny authorization for restricted role', () => {
      const req = { user: { role: 'analyst' } };
      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      const next = jest.fn();

      const middleware = authorize(['admin']);
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
    });
  });

  describe('Auth Endpoints Payload Validation (Integration)', () => {
    it('POST /api/auth/register should return 400 when body is invalid', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'invalid-email', password: '123' });
      
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('POST /api/auth/login should return 400 when body is invalid', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'not-an-email' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });
  });
});
