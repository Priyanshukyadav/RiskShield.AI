const { verifyToken } = require('../utils/auth');
const logger = require('../utils/logger');
const config = require('../config');

const authenticate = (req, res, next) => {
  const isDevOrDemo = config.env !== 'production' && config.env !== 'test';

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      if (isDevOrDemo) {
        req.user = { userId: 'USR-DEMO-ANALYST', email: 'demo@riskshield.ai', role: 'analyst' };
        return next();
      }

      return res.status(401).json({
        error: {
          message: 'Access Denied: No Token Provided',
          status: 401
        }
      });
    }

    const token = authHeader.split(' ')[1];
    if (isDevOrDemo && (!token || token === 'undefined' || token === 'null')) {
      req.user = { userId: 'USR-DEMO-ANALYST', email: 'demo@riskshield.ai', role: 'analyst' };
      return next();
    }

    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    if (isDevOrDemo) {
      req.user = { userId: 'USR-DEMO-ANALYST', email: 'demo@riskshield.ai', role: 'analyst' };
      return next();
    }

    logger.warn(`Authentication failed: ${err.message}`);
    return res.status(401).json({
      error: {
        message: 'Invalid or Expired Token',
        status: 401
      }
    });
  }
};

const authorize = (roles = []) => {
  if (typeof roles === 'string') {
    roles = [roles];
  }

  return (req, res, next) => {
    const isDevOrDemo = config.env !== 'production' && config.env !== 'test';

    if (!req.user) {
      if (isDevOrDemo) {
        req.user = { userId: 'USR-DEMO-ANALYST', email: 'demo@riskshield.ai', role: 'analyst' };
      } else {
        return res.status(401).json({
          error: {
            message: 'Unauthorized',
            status: 401
          }
        });
      }
    }

    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          message: 'Forbidden: Insufficient Permissions',
          status: 403
        }
      });
    }

    next();
  };
};

module.exports = {
  authenticate,
  authorize
};
