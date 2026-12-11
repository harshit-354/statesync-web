import { Router } from 'express';
import healthRoutes from './health.routes.js';

// Every API route is mounted here under /api. Later phases add
// auth, dashboards, datasets and state.
const router = Router();

router.use('/health', healthRoutes);

export default router;
