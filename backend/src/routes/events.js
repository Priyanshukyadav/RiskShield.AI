const express = require('express');
const joi = require('joi');
const { processEvent } = require('../services/riskEngine');
const { Event, RiskAssessment } = require('../models');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

const eventValidationSchema = joi.object({
  eventId: joi.string().optional(),
  userId: joi.string().required(),
  transactionId: joi.string().optional(),
  timestamp: joi.date().optional(),
  amount: joi.number().required().min(0),
  currency: joi.string().default('INR'),
  paymentMethod: joi.string().required(),
  transactionStatus: joi.string().default('PENDING'),
  accountAgeDays: joi.number().min(0).default(30),
  deviceId: joi.string().required(),
  ipHash: joi.string().required(),
  location: joi.string().default('Mumbai, IN'),
  loginAttempts24h: joi.number().min(0).default(1),
  failedLogins24h: joi.number().min(0).default(0),
  deviceChanges7d: joi.number().min(0).default(0),
  paymentMethodChanges7d: joi.number().min(0).default(0),
  profileChanges24h: joi.number().min(0).default(0),
  transactions24h: joi.number().min(0).default(1),
  averageTransactionAmount: joi.number().min(0).optional(),
  amountDeviation: joi.number().optional(),
  sharedDeviceCount: joi.number().min(0).default(0),
  sharedIpCount: joi.number().min(0).default(0),
  velocityScore: joi.number().min(0).max(1).optional(),
  label: joi.number().valid(0, 1).optional(),
  source: joi.string().valid('simulator', 'api', 'razorpay').default('api'),
  synthetic: joi.boolean().default(false)
});

// POST /api/events - Process event through pipeline
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { error, value } = eventValidationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          message: error.details[0].message,
          status: 400
        }
      });
    }

    const result = await processEvent(value);

    res.status(201).json({
      eventId: result.event.eventId,
      userId: result.event.userId,
      transactionId: result.event.transactionId,
      riskScore: result.riskAssessment.riskScore,
      riskLevel: result.riskAssessment.riskLevel,
      contributingSignals: result.riskAssessment.contributingSignals,
      policyDecision: result.policyResult.policyDecision,
      matchedRule: result.policyResult.matchedRule,
      incidentId: result.incident ? result.incident.incidentId : null,
      investigation: result.investigation
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/events - List events
router.get('/', authenticate, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || 1, 10);
    const limit = parseInt(req.query.limit || 20, 10);
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.userId) query.userId = req.query.userId;

    let events = [];
    let total = 0;

    try {
      [events, total] = await Promise.all([
        Event.find(query).sort({ timestamp: -1 }).skip(skip).limit(limit).lean(),
        Event.countDocuments(query)
      ]);
    } catch (err) {
      logger.warn(`Events DB query fallback: ${err.message}`);
    }

    res.json({
      events,
      total,
      page,
      limit
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/events/:id - Get detailed event
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const eventId = req.params.id;
    let event = null;
    let riskAssessment = null;

    try {
      event = await Event.findOne({ eventId }).lean();
      if (event) {
        riskAssessment = await RiskAssessment.findOne({ eventId }).lean();
      }
    } catch (err) {
      logger.warn(`Event DB lookup failed: ${err.message}`);
    }

    if (!event) {
      return res.status(404).json({
        error: {
          message: `Event not found: ${eventId}`,
          status: 404
        }
      });
    }

    res.json({
      event,
      riskAssessment
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
