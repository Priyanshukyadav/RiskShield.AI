/**
 * Incident Service
 * Handles automatic incident creation, retrieval, and analyst review workflows.
 */

const { v4: uuidv4 } = require('uuid');
const { Incident, Review, Event, RiskAssessment, Investigation, AuditLog } = require('../models');
const { createAuditLog } = require('./auditService');
const logger = require('../utils/logger');

const createIncident = async (event, riskAssessment, investigation, policyResult) => {
  if (!['ADDITIONAL_VERIFICATION', 'MANUAL_REVIEW'].includes(policyResult.policyDecision)) {
    return null; // Incidents only created for step-up verification or manual review
  }

  const incidentId = `INC-${uuidv4().split('-')[0].toUpperCase()}`;

  const incidentData = {
    incidentId,
    eventId: event.eventId,
    userId: event.userId,
    riskScore: riskAssessment.riskScore,
    riskLevel: riskAssessment.riskLevel,
    contributingSignals: riskAssessment.contributingSignals || [],
    investigationId: investigation ? investigation.investigationId : null,
    policyDecision: policyResult.policyDecision,
    policyVersion: policyResult.policyVersion,
    matchedRule: policyResult.matchedRule,
    status: 'pending',
    assignedTo: 'UNASSIGNED'
  };

  if (require('mongoose').connection.readyState === 1) {
    try {
      const doc = await Incident.create(incidentData);
      return doc.toObject();
    } catch (err) {
      logger.warn(`Failed to save incident to DB: ${err.message}`);
    }
  }
  return incidentData;
};

const getIncidents = async (filter = {}, page = 1, limit = 20) => {
  const query = {};
  if (filter.status) query.status = filter.status;
  if (filter.riskLevel) query.riskLevel = filter.riskLevel;

  const skip = (page - 1) * limit;

  try {
    const [incidents, total] = await Promise.all([
      Incident.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Incident.countDocuments(query)
    ]);
    return { incidents, total, page, limit };
  } catch (err) {
    logger.warn(`Failed to fetch incidents from DB: ${err.message}`);
    return { incidents: [], total: 0, page, limit };
  }
};

const getIncidentById = async (incidentId) => {
  try {
    const incident = await Incident.findOne({ incidentId }).lean();
    if (!incident) return null;

    const [event, riskAssessment, investigation, reviews, auditLogs] = await Promise.all([
      Event.findOne({ eventId: incident.eventId }).lean(),
      RiskAssessment.findOne({ eventId: incident.eventId }).lean(),
      incident.investigationId ? Investigation.findOne({ investigationId: incident.investigationId }).lean() : null,
      Review.find({ incidentId }).sort({ timestamp: -1 }).lean(),
      AuditLog.find({ eventId: incident.eventId }).sort({ timestamp: -1 }).lean()
    ]);

    return {
      ...incident,
      event,
      riskAssessment,
      investigation,
      reviews: reviews || [],
      auditLogs: auditLogs || []
    };
  } catch (err) {
    logger.warn(`Failed to fetch incident by ID from DB: ${err.message}`);
    return null;
  }
};

const submitReview = async (incidentId, reviewerId, decision, reason) => {
  const validDecisions = ['approved', 'rejected', 'escalated', 'false_positive'];
  if (!validDecisions.includes(decision)) {
    throw new Error(`Invalid review decision. Must be one of: ${validDecisions.join(', ')}`);
  }

  try {
    const incident = await Incident.findOne({ incidentId });
    if (!incident) {
      throw new Error(`Incident not found: ${incidentId}`);
    }

    // Create Review document
    const review = await Review.create({
      incidentId,
      reviewer: reviewerId,
      decision,
      reason,
      timestamp: new Date()
    });

    // Update Incident status
    incident.status = decision;
    incident.assignedTo = reviewerId;
    await incident.save();

    // Create Audit Log record for review
    await createAuditLog({
      eventId: incident.eventId,
      riskScore: incident.riskScore,
      riskLevel: incident.riskLevel,
      policyVersion: incident.policyVersion,
      aiInvestigationId: incident.investigationId,
      recommendedAction: incident.policyDecision,
      finalAction: decision.toUpperCase(),
      reviewer: reviewerId,
      reviewReason: reason
    });

    return {
      incident: incident.toObject(),
      review: review.toObject()
    };
  } catch (err) {
    logger.error(`Error submitting review for ${incidentId}: ${err.message}`);
    throw err;
  }
};

module.exports = {
  createIncident,
  getIncidents,
  getIncidentById,
  submitReview
};
