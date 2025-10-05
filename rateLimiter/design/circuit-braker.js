class CircuitBreaker {
  constructor(
    failureThreshold = 5,
    cooldownPeriod = 10000,
    requestTimeout = 3000
  ) {
    this.failureThreshold = failureThreshold;
    this.cooldownPeriod = cooldownPeriod;
    this.requestTimeout = requestTimeout;
    this.failures = 0;
    this.lastFailureTime = null;
    this.state = "CLOSED"; // CLOSED | OPEN | HALF-OPEN
  }

  async isOpen() {
    // If OPEN and cooldown not passed → fail fast
    if (this.state === "OPEN") {
      if (Date.now() - this.lastFailureTime > this.cooldownPeriod) {
        this.state = "HALF-OPEN";
      } else {
        throw new Error("Circuit is OPEN - Failing Fast");
      }
    }

    try {
      // Run action with timeout
      const result = await Promise.race([
        action(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Timeout")), this.requestTimeout)
        ),
      ]);

      this.success(); // Success resets circuit
      return result;
    } catch (err) {
      this.fail(); // Failure increases failure count
      throw err;
    }
  }

  success() {
    this.failures = 0; // Reset failure counter
    this.state = "CLOSED"; // Back to normal
  }

  fail() {
    this.failures++;
    this.lastFailureTime = Date.now();
    if (this.failures >= this.failureThreshold) {
      this.state = "OPEN"; // Too many failures → trip circuit
    }
  }
}

module.exports = CircuitBreaker;
