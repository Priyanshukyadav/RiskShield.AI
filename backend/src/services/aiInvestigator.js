/**
 * AI Investigator Service
 * Orchestrates AI investigation providers with fallback support and database persistence.
 */

const { v4: uuidv4 } = require('uuid');
const config = require('../config');
const logger = require('../utils/logger');
const OpenAIProvider = require('../providers/openaiProvider');
const DeterministicFallbackProvider = require('../providers/fallbackProvider');
const { Investigation } = require('../models');

const openaiProvider = new OpenAIProvider();
const fallbackProvider = new DeterministicFallbackProvider();

const runInvestigation = async (event, riskAssessment) => {
  let result;
  const useOpenAI = config.ai.provider === 'openai' && openaiProvider.isAvailable();

  if (useOpenAI) {
    try {
      logger.info(`Running AI investigation using OpenAIProvider for event ${event.eventId}...`);
      result = await openaiProvider.investigate(event, riskAssessment);
    } catch (err) {
      logger.warn(`OpenAI investigation failed: ${err.message}. Falling back to DeterministicFallbackProvider.`);
      result = await fallbackProvider.investigate(event, riskAssessment);
    }
  } else {
    logger.info(`Running AI investigation using DeterministicFallbackProvider for event ${event.eventId}...`);
    result = await fallbackProvider.investigate(event, riskAssessment);
  }

  const investigationId = `INV-${uuidv4().split('-')[0].toUpperCase()}`;

  const investigationData = {
    investigationId,
    eventId: event.eventId,
    provider: result.provider,
    summary: result.summary,
    riskLevel: result.riskLevel,
    confidence: result.confidence,
    keySignals: result.keySignals,
    possibleScenario: result.possibleScenario,
    recommendedAction: result.recommendedAction,
    reasoning: result.reasoning,
    latencyMs: result.latencyMs
  };

  // Attempt DB persistence if DB is connected
  if (require('mongoose').connection.readyState === 1) {
    try {
      const doc = await Investigation.create(investigationData);
      return doc.toObject();
    } catch (err) {
      logger.warn(`Failed to save investigation to DB: ${err.message}`);
    }
  }
  return investigationData;
};

module.exports = {
  runInvestigation
};
