const express = require('express');
const mongoose = require('mongoose');
const axios = require('axios');
const config = require('../config');
const logger = require('../utils/logger');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

router.get('/ready', async (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  let mlServiceConnected = false;
  
  try {
    const mlHealthRes = await axios.get(`${config.mlService.url}/health`, { timeout: 2000 });
    if (mlHealthRes.status === 200) {
      mlServiceConnected = true;
    }
  } catch (err) {
    logger.warn(`Ready check failed for ML Service: ${err.message}`);
  }

  const isReady = dbConnected && mlServiceConnected;

  res.status(isReady ? 200 : 503).json({
    status: isReady ? 'ready' : 'not_ready',
    database: dbConnected ? 'connected' : 'disconnected',
    mlService: mlServiceConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
