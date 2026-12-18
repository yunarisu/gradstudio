import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { rejectExtraQueryParams } from '../middleware/validate.js';
import { getStudioSettings, updateStudioSettings } from '../services/settings.service.js';

const router = Router();

router.get(
  '/settings',
  authenticate,
  requireRole('superadmin'),
  rejectExtraQueryParams([]),
  async (_req, res, next) => {
    try {
      const result = await getStudioSettings();
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

router.put(
  '/settings',
  authenticate,
  requireRole('superadmin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const result = await updateStudioSettings(req.body);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
