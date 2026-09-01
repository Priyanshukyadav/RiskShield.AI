/**
 * Deterministic Policy Engine
 * Evaluates risk score and signals against policy rules to produce actionable decisions.
 */

const POLICY_VERSION = 'v1.0.0';

const evaluatePolicy = (riskAssessment, aiInvestigation = null) => {
  const riskScore = Number(riskAssessment.riskScore || 0);
  const riskLevel = riskAssessment.riskLevel || (riskScore >= 70 ? 'HIGH' : riskScore >= 40 ? 'MEDIUM' : 'LOW');

  let policyDecision = 'ALLOW';
  let matchedRule = 'RULE_LOW_RISK_AUTO_ALLOW';

  if (riskLevel === 'HIGH' || riskScore >= 70) {
    policyDecision = 'MANUAL_REVIEW';
    matchedRule = 'RULE_HIGH_RISK_MANUAL_REVIEW';
  } else if (riskLevel === 'MEDIUM' || riskScore >= 40) {
    policyDecision = 'ADDITIONAL_VERIFICATION';
    matchedRule = 'RULE_MEDIUM_RISK_STEP_UP_VERIFY';
  } else {
    policyDecision = 'ALLOW';
    matchedRule = 'RULE_LOW_RISK_AUTO_ALLOW';
  }

  return {
    policyDecision,
    policyVersion: POLICY_VERSION,
    matchedRule,
    llmAdvisory: aiInvestigation ? aiInvestigation.recommendedAction : null
  };
};

module.exports = {
  evaluatePolicy,
  POLICY_VERSION
};
