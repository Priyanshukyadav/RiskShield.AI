/**
 * OpenAI AI Provider
 * Integration with OpenAI Chat Completions API with fallback capability.
 */

const axios = require('axios');
const config = require('../config');
const logger = require('../utils/logger');

class OpenAIProvider {
  constructor() {
    this.name = 'openai';
    this.apiKey = config.ai.openaiApiKey;
    this.model = config.ai.model || 'gpt-3.5-turbo';
  }

  isAvailable() {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async investigate(event, riskAssessment) {
    if (!this.isAvailable()) {
      throw new Error('OpenAI API key is missing or empty.');
    }

    const startTime = Date.now();
    const prompt = `Analyze the following fintech transaction event for fraud risk:
Event ID: ${event.eventId}
User ID: ${event.userId}
Amount: ${event.amount} ${event.currency}
Risk Score: ${riskAssessment.riskScore}
Risk Level: ${riskAssessment.riskLevel}
Contributing Signals: ${JSON.stringify(riskAssessment.contributingSignals)}

Respond strictly in JSON with the following structure:
{
  "summary": "Short summary",
  "riskLevel": "${riskAssessment.riskLevel}",
  "confidence": 0.85,
  "keySignals": ["signal1", "signal2"],
  "possibleScenario": "Explanation of potential fraud scenario",
  "recommendedAction": "ALLOW" | "ADDITIONAL_VERIFICATION" | "MANUAL_REVIEW",
  "reasoning": "Detailed technical explanation"
}`;

    try {
      const res = await axios.post('https://api.openai.com/v1/chat/completions', {
        model: this.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        response_format: { type: 'json_object' }
      }, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });

      const content = res.data.choices[0].message.content;
      const parsed = JSON.parse(content);
      const latencyMs = Date.now() - startTime;

      return {
        provider: this.name,
        summary: parsed.summary || `AI Investigation for ${event.eventId}`,
        riskLevel: parsed.riskLevel || riskAssessment.riskLevel,
        confidence: Number(parsed.confidence || 0.85),
        keySignals: parsed.keySignals || riskAssessment.contributingSignals,
        possibleScenario: parsed.possibleScenario || 'Suspicious activity detected',
        recommendedAction: parsed.recommendedAction || 'MANUAL_REVIEW',
        reasoning: parsed.reasoning || 'LLM analysis completed.',
        latencyMs
      };
    } catch (err) {
      logger.warn(`OpenAI Provider error (${err.message}). Defaulting to fallback.`);
      throw err;
    }
  }
}

module.exports = OpenAIProvider;
