const { verifyToken } = require('../utils/auth');
const logger = require('../utils/logger');

const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: {
          message: 'Access Denied: No Token Provided',
          status: 401
        }
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (err) {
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
    if (!req.user) {
      return res.status(401).json({
        error: {
          message: 'Unauthorized',
          status: 401
        }
      });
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
