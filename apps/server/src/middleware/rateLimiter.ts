// server/src/middleware/rateLimiter.ts
import rateLimit from 'express-rate-limit';

// General API limiter: 600 requests per 15 minutes per IP (~40 req/min, safe for active cashier billing)
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 600, 
  message: { error: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter limiter for Auth routes: 15 requests per 15 minutes to defend against credential brute-forcing
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { error: 'Too many login/register attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Dedicated limiter for Sync operations: 150 batch sync calls per 15 minutes
export const syncLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 150,
  message: { error: 'Sync frequency limit reached. Please retry in a few minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});