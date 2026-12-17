import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  assertBodyObject,
  checkUnknownFields,
  rejectExtraQueryParams,
} from '../middleware/validate.js';
import { checkAvailability, listResources } from '../services/availability.service.js';

const router = Router();

router.get(
  '/resources',
  authenticate,
  requireRole('admin'),
  rejectExtraQueryParams([]),
  async (_req, res, next) => {
    try {
      const resources = await listResources(pool);
      res.status(200).json(resources);
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/availability/check',
  authenticate,
  requireRole('admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['segments', 'excludeBookingId']);

      const result = await checkAvailability(pool, {
        segments: body.segments,
        excludeBookingId: body.excludeBookingId ?? null,
      });

      res.status(200).json({
        available: result.available,
        conflicts: result.conflicts,
        alternative: result.alternative,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
