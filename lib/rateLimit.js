// lib/rateLimit.js
// Simple sliding-window rate limiter.
// Uses in-memory Map for single instances (fine for Vercel serverless — each
// function is isolated, so limits are per-instance, not global).
// Swap the store for Redis in production if you need cross-instance limiting.

const store = new Map();

/**
 * Check if a key is within the rate limit.
 *
 * @param {string}  key       - Unique identifier (e.g. userId, IP)
 * @param {number}  limit     - Max requests allowed in the window
 * @param {number}  windowMs  - Window size in milliseconds
 * @returns {{ allowed: boolean, remaining: number, resetAt: Date }}
 */
export function checkRateLimit(key, limit, windowMs) {
  const now = Date.now();
  const windowStart = now - windowMs;

  // Get existing timestamps for this key, filter out expired ones
  const timestamps = (store.get(key) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= limit) {
    const oldestInWindow = timestamps[0];
    const resetAt = new Date(oldestInWindow + windowMs);
    return { allowed: false, remaining: 0, resetAt };
  }

  timestamps.push(now);

  // Evict old keys to prevent memory leaks (keep map under control)
  if (store.size > 10_000) {
    const firstKey = store.keys().next().value;
    store.delete(firstKey);
  }

  store.set(key, timestamps);

  return {
    allowed:   true,
    remaining: limit - timestamps.length,
    resetAt:   new Date(now + windowMs),
  };
}

/**
 * Pre-built limiters for common API endpoints.
 */
export const limiters = {
  // Player lookup: free=3/hr, paid=unlimited
  playerLookupFree: (userId) =>
    checkRateLimit(`player:free:${userId}`, 3, 60 * 60 * 1000),

  // Auth: 10 login attempts per 15 min per IP (brute-force protection)
  login: (ip) =>
    checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000),

  // Registration: 5 per hour per IP
  register: (ip) =>
    checkRateLimit(`register:${ip}`, 5, 60 * 60 * 1000),

  // AI endpoints: 20/hr for climb, 50/hr for pro
  ghostCoach: (userId, tier) =>
    checkRateLimit(`ghost:${userId}`, tier === "pro" ? 50 : 20, 60 * 60 * 1000),

  deckBuilder: (userId, tier) =>
    checkRateLimit(`deckbuild:${userId}`, tier === "pro" ? 30 : 10, 60 * 60 * 1000),
};
