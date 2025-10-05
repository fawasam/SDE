const Redis = require("ioredis");

class RateLimiter {
  constructor(options = {}) {
    this.redis = new Redis();
    this.limit = options.limit || 10;
    this.window = options.window || 60 * 60; // 1 hour in seconds
  }

  middleware() {
    return async (req, res, next) => {
      const userId = req.headers["x-user-id"];

      if (!userId) {
        return res.status(400).json({ error: "User ID is required" });
      }

      const currentHour = new Date().getUTCHours();
      const key = `rate:${userId}:${currentHour}`;

      try {
        const count = await this.redis.incr(key);

        if (count === 1) {
          await this.redis.expire(key, this.window);
        }

        if (count > this.limit) {
          return res
            .status(429)
            .json({ error: "Too many requests, try later" });
        }

        next();
      } catch (err) {
        console.error("Redis error:", err);
        res.status(500).json({ error: "Internal Server Error" });
      }
    };
  }
}

module.exports = RateLimiter;
