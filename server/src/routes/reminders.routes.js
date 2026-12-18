import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { rejectExtraQueryParams } from '../middleware/validate.js';
import { listRemindersForCustomer } from '../services/reminders.service.js';

const router = Router();

router.get(
  '/reminders',
  authenticate,
  requireRole('customer'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const result = await listRemindersForCustomer(req.user.id);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
