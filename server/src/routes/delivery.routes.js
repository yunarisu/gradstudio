import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  assertBodyObject,
  checkUnknownFields,
  rejectExtraQueryParams,
} from '../middleware/validate.js';
import { receiveBooking } from '../services/delivery.service.js';

const router = Router();
router.post(
  '/bookings/:bookingId/receive',
  authenticate,
  requireRole('customer'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      if (req.body !== undefined) {
        const body = assertBodyObject(req.body);
        checkUnknownFields(body, []);
      }
      const booking = await receiveBooking(req.params.bookingId, req.user);
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
