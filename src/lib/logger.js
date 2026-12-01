import pino from 'pino';
import { env } from '../config/env.js';

// One logger for the whole app. Secrets are removed from the logs.
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: ['req.headers.authorization', 'password', '*.password', '*.token', '*.secret'],
  transport: env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
});