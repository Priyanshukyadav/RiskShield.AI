const express = require('express');
const { getAuditLogs } = require('../services/auditService');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// GET /api/audit - List audit logs
router.get('/', authenticate, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || 1, 10);
    const limit = parseInt(req.query.limit || 20, 10);
    const result = await getAuditLogs({}, page, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
