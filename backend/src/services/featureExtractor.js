/**
 * Feature Extraction Service
 * Converts raw event data into normalized ML feature vectors and identifies key signals.
 */

const extractFeatures = (eventData) => {
  const amount = Number(eventData.amount || 0);
  const avgAmount = Number(eventData.averageTransactionAmount || amount || 1);
  const amountDeviation = eventData.amountDeviation !== undefined
    ? Number(eventData.amountDeviation)
    : Math.abs(amount - avgAmount);

  const loginAttempts24h = Number(eventData.loginAttempts24h || 0);
  const failedLogins24h = Number(eventData.failedLogins24h || 0);
  const deviceChanges7d = Number(eventData.deviceChanges7d || 0);
  const paymentMethodChanges7d = Number(eventData.paymentMethodChanges7d || 0);
  const profileChanges24h = Number(eventData.profileChanges24h || 0);
  const transactions24h = Number(eventData.transactions24h || 1);
  const sharedDeviceCount = Number(eventData.sharedDeviceCount || 0);
  const sharedIpCount = Number(eventData.sharedIpCount || 0);
  const accountAgeDays = Number(eventData.accountAgeDays || 30);
  const velocityScore = eventData.velocityScore !== undefined
    ? Number(eventData.velocityScore)
    : Math.min(1.0, transactions24h / 10);

  // ML feature vector
  const featureVector = {
    amount,
    account_age_days: accountAgeDays,
    login_attempts_24h: loginAttempts24h,
    failed_logins_24h: failedLogins24h,
    device_changes_7d: deviceChanges7d,
    payment_method_changes_7d: paymentMethodChanges7d,
    profile_changes_24h: profileChanges24h,
    transactions_24h: transactions24h,
    average_transaction_amount: avgAmount,
    amount_deviation: amountDeviation,
    shared_device_count: sharedDeviceCount,
    shared_ip_count: sharedIpCount,
    velocity_score: velocityScore
  };

  // Identify contributing signals
  const contributingSignals = [];
  if (failedLogins24h >= 3) contributingSignals.push('MULTIPLE_FAILED_LOGINS');
  if (amountDeviation > 2 * avgAmount) contributingSignals.push('HIGH_AMOUNT_DEVIATION');
  if (deviceChanges7d >= 2) contributingSignals.push('FREQUENT_DEVICE_CHANGES');
  if (sharedDeviceCount >= 3) contributingSignals.push('SHARED_DEVICE_CLUSTER');
  if (sharedIpCount >= 4) contributingSignals.push('SHARED_IP_CLUSTER');
  if (velocityScore > 0.7) contributingSignals.push('HIGH_TRANSACTION_VELOCITY');
  if (accountAgeDays < 7 && amount > 5000) contributingSignals.push('NEW_ACCOUNT_HIGH_VALUE');

  return {
    featureVector,
    contributingSignals
  };
};

module.exports = {
  extractFeatures
};
