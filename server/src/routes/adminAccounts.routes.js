import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { rejectExtraQueryParams } from '../middleware/validate.js';
import { createAdminAccount, listAdminAccounts } from '../services/adminAccounts.service.js';

const router = Router();

router.get(
  '/admin-accounts',
  authenticate,
  requireRole('superadmin'),
  rejectExtraQueryParams([]),
  async (_req, res, next) => {
    try {
      const result = await listAdminAccounts();
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/admin-accounts',
  authenticate,
  requireRole('superadmin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const result = await createAdminAccount(req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
