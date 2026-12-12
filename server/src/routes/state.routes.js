import { Router } from 'express';
import { getLatestState, getState, putState } from '../controllers/state.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { putStateSchema, stateParamsSchema } from '../validators/state.validators.js';

const router = Router();

router.use(requireAuth);

// Must come before /:dashboardId, or "latest" would be read as an id.
router.get('/latest', getLatestState);
router.get('/:dashboardId', validate(stateParamsSchema), getState);
router.put('/:dashboardId', validate(putStateSchema), putState);

export default router;
