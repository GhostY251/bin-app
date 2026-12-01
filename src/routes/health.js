import { Router } from 'express';
import { healthz, readyz } from '../controllers/health.js';

export const healthRoutes = Router();
healthRoutes.get('/healthz', healthz);
healthRoutes.get('/readyz', readyz);