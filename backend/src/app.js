const express = require('express');
const cors = require('cors');
const config = require('./config');
const { connectDB } = require('./config/db');
const logger = require('./utils/logger');
const requestLogger = require('./middleware/requestLogger');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const routes = require('./routes');

const rateLimit = require('express-rate-limit');

const app = express();
const PORT = config.port;

// --- Rate Limiter ---
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 1000 : 100, // Limit each IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Too many requests, please try again later.', status: 429 } }
});

// --- Core Middleware ---
app.use(cors());
app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// --- Request Logging ---
app.use(requestLogger);

// --- Root Route ---
app.get('/', (req, res) => {
  res.json({
    name: 'RiskShield AI',
    version: '1.0.0',
    status: 'running',
  });
});

// --- Register Routes ---
app.use(routes);

// --- 404 handler ---
app.use(notFoundHandler);

// --- Error handler ---
app.use(errorHandler);

// --- Start Server ---
if (require.main === module) {
  // Connect to DB first, then listen
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        logger.info(`RiskShield AI Backend running on port ${PORT} in ${config.env} mode`);
      });
    })
    .catch((err) => {
      logger.error(`Failed to start backend server: ${err.message}`);
      process.exit(1);
    });
}

module.exports = app;
