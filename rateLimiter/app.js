const express = require("express");
const RateLimiter = require("./design/rateLimiter");
const CircuitBreaker = require("./design/circuit-braker");

const app = express();
const rateLimiter = new RateLimiter({ limit: 10, window: 60 * 60 });
const breaker = new CircuitBreaker();

// Example API route

app.get("/rate-limiter", rateLimiter.middleware(), (req, res) => {
  res.json({ message: "Request successful!" });
});

async function fakePayment() {
  // simulate failure 50% of the time
  if (Math.random() < 0.5) throw new Error("Payment API failed!");
  return "Payment Success";
}

app.get("/circuit-braker", rateLimiter.middleware(), (req, res) => {
  res.json({ message: "Request successful!" });
});

app.listen(8000, () => {
  console.log("Server running on http://localhost:8000");
});
