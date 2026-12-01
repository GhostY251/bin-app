import { randomUUID } from 'node:crypto';

// Gives every request an id, so one request can be followed through the logs.
export function requestId(req, res, next) {
  req.id = req.get('x-request-id') || randomUUID();
  res.set('x-request-id', req.id);
  next();
}