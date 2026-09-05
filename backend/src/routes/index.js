const express = require('express');
const healthRoutes = require('./health');
const authRoutes = require('./auth');
const eventRoutes = require('./events');
const incidentRoutes = require('./incidents');
const auditRoutes = require('./audit');
const dashboardRoutes = require('./dashboard');
const simulatorRoutes = require('./simulator');
const razorpayRoutes = require('./razorpay');

const router = express.Router();

// Register health routes at root
router.use('/', healthRoutes);

// Register API routes
router.use('/api/auth', authRoutes);
router.use('/api/events', eventRoutes);
router.use('/api/incidents', incidentRoutes);
router.use('/api/audit', auditRoutes);
router.use('/api/dashboard', dashboardRoutes);
router.use('/api/simulator', simulatorRoutes);
router.use('/api/razorpay', razorpayRoutes);

module.exports = router;
