import { Router } from 'express';
import authRoutes from './auth.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import datasetRoutes from './dataset.routes.js';
import healthRoutes from './health.routes.js';

// Every API route is mounted here under /api. Phase 5 adds state.
const router = Router();

router.use('/auth', authRoutes);
router.use('/dashboards', dashboardRoutes);
router.use('/datasets', datasetRoutes);
router.use('/health', healthRoutes);

export default router;
