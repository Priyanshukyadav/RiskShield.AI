const express = require('express');
const joi = require('joi');
const { getIncidents, getIncidentById, submitReview } = require('../services/incidentService');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const reviewSchema = joi.object({
  decision: joi.string().valid('approved', 'rejected', 'escalated', 'false_positive').required(),
  reason: joi.string().required().min(3)
});

// GET /api/incidents - List incidents
router.get('/', authenticate, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || 1, 10);
    const limit = parseInt(req.query.limit || 20, 10);
    const filter = {
      status: req.query.status,
      riskLevel: req.query.riskLevel
    };

    const result = await getIncidents(filter, page, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/incidents/:id - Get incident details
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const incidentId = req.params.id;
    const incidentDetails = await getIncidentById(incidentId);

    if (!incidentDetails) {
      return res.status(404).json({
        error: {
          message: `Incident not found: ${incidentId}`,
          status: 404
        }
      });
    }

    res.json(incidentDetails);
  } catch (err) {
    next(err);
  }
});

// POST /api/incidents/:id/review - Analyst review action
router.post('/:id/review', authenticate, async (req, res, next) => {
  try {
    const incidentId = req.params.id;
    const { error, value } = reviewSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: {
          message: error.details[0].message,
          status: 400
        }
      });
    }

    const reviewerId = req.user.userId || req.user.email || 'USR-ANALYST';
    const result = await submitReview(incidentId, reviewerId, value.decision, value.reason);

    res.json({
      message: 'Review submitted successfully',
      incident: result.incident,
      review: result.review
    });
  } catch (err) {
    if (err.message.includes('not found')) {
      return res.status(404).json({
        error: {
          message: err.message,
          status: 404
        }
      });
    }
    next(err);
  }
});

module.exports = router;
