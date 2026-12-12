import { Router } from 'express';
import {
  createDashboard,
  deleteDashboard,
  getDashboard,
  listDashboards,
  updateDashboard,
} from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import {
  createDashboardSchema,
  dashboardIdSchema,
  updateDashboardSchema,
} from '../validators/dashboard.validators.js';

const router = Router();

// Applies to every route below, so a new one can't forget it.
router.use(requireAuth);

router.get('/', listDashboards);
router.post('/', validate(createDashboardSchema), createDashboard);
router.get('/:id', validate(dashboardIdSchema), getDashboard);
router.patch('/:id', validate(updateDashboardSchema), updateDashboard);
router.delete('/:id', validate(dashboardIdSchema), deleteDashboard);

export default router;
