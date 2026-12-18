import { Router } from 'express';
import { rejectExtraQueryParams } from '../middleware/validate.js';
import { getCatalog } from '../services/catalog.service.js';

const router = Router();

router.get('/catalog', rejectExtraQueryParams([]), async (_req, res, next) => {
  try {
    const result = await getCatalog();
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
