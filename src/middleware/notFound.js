import { AppError } from '../lib/errors.js';

// Runs when no route matched.
export function notFoundHandler(req, _res, next) {
  next(new AppError(404, 'not_found', `Route ${req.method} ${req.path} not found`));
}