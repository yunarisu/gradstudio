import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  assertBodyObject,
  checkUnknownFields,
  rejectExtraQueryParams,
} from '../middleware/validate.js';
import { listJobsForStaff, updateJobStatus } from '../services/jobs.service.js';

const router = Router();
router.get(
  '/jobs',
  authenticate,
  requireRole('staff'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const items = await listJobsForStaff(req.user.id);
      res.status(200).json({ items });
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  '/jobs/:jobId',
  authenticate,
  requireRole('staff'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['status']);
      const job = await updateJobStatus(req.params.jobId, body.status, req.user.id);
      res.status(200).json({ job });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
