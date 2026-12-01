import { logger } from '../lib/logger.js';

// Writes one log line per request, when the response is finished.
export function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Math.round(Number(process.hrtime.bigint() - start) / 1e6);
    const level = req.path === '/healthz' ? 'debug' : 'info';
    logger[level]({ reqId: req.id, method: req.method, url: req.originalUrl, status: res.statusCode, ms }, 'request');
  });
  next();
}