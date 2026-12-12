import { Router } from 'express';
import authRoutes from './auth.routes.js';
import healthRoutes from './health.routes.js';

// Every API route is mounted here under /api. Later phases add
// dashboards, datasets and state.
const router = Router();

router.use('/auth', authRoutes);
router.use('/health', healthRoutes);

export default router;
