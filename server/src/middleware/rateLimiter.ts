// server/src/middleware/rateLimiter.ts
import rateLimit from 'express-rate-limit';

// General API limiter: 100 requests per 15 minutes per IP
// NOTE: If deploying to Render/Heroku/AWS, ensure you add `app.set('trust proxy', 1);` in your app.ts
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 100, 
  message: { error: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter limiter for Auth routes: 10 requests per 10 minutes
export const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login/register attempts. Please try again later.' },
});