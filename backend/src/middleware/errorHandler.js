const logger = require('../utils/logger');
const config = require('../config');

// Centralized error handler
const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  const isProduction = config.env === 'production';

  // Log error
  logger.error(`${req.method} ${req.originalUrl} - Status: ${status} - Error: ${err.message}`, {
    stack: err.stack,
    body: req.body,
    query: req.query
  });

  // Safe message in production
  let message = err.message;
  if (status === 500 && isProduction) {
    message = 'Internal Server Error';
  }

  res.status(status).json({
    error: {
      message,
      status,
      ...(isProduction ? {} : { stack: err.stack })
    }
  });
};

// Centralized 404 handler
const notFoundHandler = (req, res, next) => {
  const err = new Error(`Not Found: ${req.originalUrl}`);
  err.status = 404;
  next(err);
};

module.exports = {
  errorHandler,
  notFoundHandler
};
