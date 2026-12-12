import { Router } from 'express';
import { getDataset, listDatasets } from '../controllers/dataset.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { datasetKeySchema } from '../validators/dataset.validators.js';

const router = Router();

router.use(requireAuth);

router.get('/', listDatasets);
router.get('/:key', validate(datasetKeySchema), getDataset);

export default router;
