import { rateLimit } from 'express-rate-limit';
import { AppError } from '../lib/errors.js';

// When a limit is hit, send the error to the normal error handler.
const handler = (_req, _res, next) => next(new AppError(429, 'rate_limited', 'Too many requests, try again later'));

// 120 requests per minute per IP, for everything except the liveness check.
export const globalLimiter = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.path === '/healthz',
  handler,
});