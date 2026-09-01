const mongoose = require('mongoose');
const config = require('./index');
const logger = require('../utils/logger');

let isConnected = false;

const connectDB = async (retries = 5, delay = 5000) => {
  // If already connected, return
  if (isConnected) {
    return;
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      logger.info(`Connecting to MongoDB... (Attempt ${attempt}/${retries})`);
      const conn = await mongoose.connect(config.mongodb.uri, {
        serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      });
      isConnected = true;
      logger.info(`MongoDB Connected: ${conn.connection.host}`);
      return conn;
    } catch (err) {
      logger.error(`MongoDB connection failed (Attempt ${attempt}/${retries}): ${err.message}`);
      if (attempt === retries) {
        logger.error('Max MongoDB connection retries reached. Exiting.');
        throw err;
      }
      logger.info(`Waiting ${delay / 1000}s before retrying...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('MongoDB disconnected successfully.');
  }
};

// Listen to connection events
mongoose.connection.on('disconnected', () => {
  isConnected = false;
  logger.warn('MongoDB disconnected!');
});

mongoose.connection.on('error', (err) => {
  logger.error(`MongoDB error event: ${err.message}`);
});

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionState: () => mongoose.connection.readyState
};
