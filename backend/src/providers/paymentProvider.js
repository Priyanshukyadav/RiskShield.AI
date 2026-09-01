/**
 * Payment Event Provider Interface
 * Abstract base class for financial transaction event providers.
 */

class PaymentEventProvider {
  constructor(name) {
    this.name = name;
  }

  isAvailable() {
    return true;
  }

  async parseWebhook(headers, body) {
    throw new Error('parseWebhook method must be implemented by concrete subclass.');
  }

  transformEvent(rawPayload) {
    throw new Error('transformEvent method must be implemented by concrete subclass.');
  }
}

module.exports = PaymentEventProvider;
