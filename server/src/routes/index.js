import { Router } from 'express';
import authRoutes from './auth.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import datasetRoutes from './dataset.routes.js';
import healthRoutes from './health.routes.js';
import stateRoutes from './state.routes.js';

// Every API route is mounted here under /api.
const router = Router();

router.use('/auth', authRoutes);
router.use('/dashboards', dashboardRoutes);
router.use('/datasets', datasetRoutes);
router.use('/health', healthRoutes);
router.use('/state', stateRoutes);

export default router;
