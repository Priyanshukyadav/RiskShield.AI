/**
 * Deterministic Fallback AI Provider
 * Provides structured evidence-based explanations without external API dependencies.
 */

class DeterministicFallbackProvider {
  constructor() {
    this.name = 'deterministic_fallback';
  }

  isAvailable() {
    return true;
  }

  async investigate(event, riskAssessment) {
    const startTime = Date.now();
    const signals = riskAssessment.contributingSignals || [];
    const riskLevel = riskAssessment.riskLevel || 'LOW';
    const riskScore = riskAssessment.riskScore || 0;

    let possibleScenario = 'Standard transaction profile with low risk indicators.';
    let recommendedAction = 'ALLOW';
    let reasoning = `Event ${event.eventId} exhibits standard transaction patterns with a risk score of ${riskScore}.`;

    if (riskLevel === 'HIGH') {
      possibleScenario = 'Potential account compromise, automated fraud bot activity, or rapid funds exfiltration.';
      recommendedAction = 'MANUAL_REVIEW';
      reasoning = `High risk score (${riskScore}/100). Triggered key signals: ${signals.join(', ') || 'High deviation'}. Immediate analyst verification recommended.`;
    } else if (riskLevel === 'MEDIUM') {
      possibleScenario = 'Elevated transaction velocity or unusual device change requiring verification.';
      recommendedAction = 'ADDITIONAL_VERIFICATION';
      reasoning = `Moderate risk score (${riskScore}/100). Triggered signals: ${signals.join(', ') || 'Velocity variance'}. Step-up verification recommended.`;
    }

    const summary = `RiskShield Automated Evidence Analysis for Event ${event.eventId}. Risk Level: ${riskLevel} (${riskScore}/100).`;
    const confidence = riskLevel === 'HIGH' ? 0.90 : (riskLevel === 'MEDIUM' ? 0.80 : 0.95);

    const latencyMs = Date.now() - startTime;

    return {
      provider: this.name,
      summary,
      riskLevel,
      confidence,
      keySignals: signals.length ? signals : ['STANDARD_PATTERN'],
      possibleScenario,
      recommendedAction,
      reasoning,
      latencyMs
    };
  }
}

module.exports = DeterministicFallbackProvider;
