import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';
import { env } from '../config/env.js';

const send = (res, status, code, message, details) =>
  res.status(status).json({ error: { code, message, ...(details ? { details } : {}) } });

// Express calls this for every error. It turns each kind of error into the same JSON shape.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) return send(res, err.status, err.code, err.message, err.details);

  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return send(res, 400, 'validation_error', 'Invalid input', details);
  }

  // Errors thrown by express.json() and express.urlencoded()
  if (err.type === 'entity.parse.failed') return send(res, 400, 'validation_error', 'Invalid JSON body');
  if (err.type === 'entity.too.large') return send(res, 413, 'payload_too_large', 'Request body is too large');

  logger.error({ err, reqId: req.id }, 'unhandled error');
  return send(res, 500, 'internal_error', env.NODE_ENV === 'production' ? 'Internal error' : err.message);
}