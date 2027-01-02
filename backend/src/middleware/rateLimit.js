// Simple in-memory rate limiter — no external package needed.
// Suitable for a single Render instance. If you scale to multiple instances
// later, move this to Redis.

const buckets = new Map();

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

/**
 * Creates a rate-limit middleware.
 * @param {object} opts
 * @param {number} opts.windowMs  Time window in milliseconds
 * @param {number} opts.max       Max requests per window per key
 * @param {string} opts.message   Error message
 * @param {function} [opts.keyGenerator] Optional custom key function
 */
function makeLimiter({ windowMs, max, message, keyGenerator }) {
  return function limiter(req, res, next) {
    const key = keyGenerator
      ? keyGenerator(req)
      : `${getClientIp(req)}:${req.path}`;

    const now = Date.now();
    let entry = buckets.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        message:
          message ||
          `Too many requests. Please try again in ${retryAfterSec} seconds.`,
      });
    }

    next();
  };
}

// Cleanup expired buckets every 10 minutes so memory stays small.
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [k, v] of buckets.entries()) {
    if (v.resetAt <= now) buckets.delete(k);
  }
}, 10 * 60 * 1000);
if (cleanupTimer.unref) cleanupTimer.unref();

// ---- Preconfigured limiters for auth routes ----

// General auth traffic (register, login, me, etc.)
const authLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  message: 'Too many requests. Please slow down and try again later.',
});

// Strict limiter for Super Admin login attempts
const superAdminLoginLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: 'Too many Super Admin sign-in attempts. Try again later.',
});

// Forgot-password / reset-password / recovery requests
const recoveryLimiter = makeLimiter({
  windowMs: 30 * 60 * 1000,
  max: 6,
  message: 'Too many recovery attempts. Please try again later.',
});

module.exports = {
  makeLimiter,
  authLimiter,
  superAdminLoginLimiter,
  recoveryLimiter,
};