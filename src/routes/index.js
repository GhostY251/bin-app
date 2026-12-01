import { Router } from 'express';
import { healthRoutes } from './health.js';

// Every route group is mounted here. More groups are added in later steps.
export const routes = Router();
routes.use(healthRoutes);