import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  assertBodyObject,
  checkUnknownFields,
  rejectExtraQueryParams,
} from '../middleware/validate.js';
import { createPaymentAttempt, getPaymentForUser } from '../services/payments.service.js';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.post(
  '/bookings/:bookingId/payments',
  authenticate,
  requireRole('customer'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['kind']);
      const result = await createPaymentAttempt(req.params.bookingId, req.user, body.kind);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/payments/:paymentId',
  authenticate,
  requireRole('customer'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const payment = await getPaymentForUser(req.params.paymentId, req.user);
      res.status(200).json({ payment });
    } catch (error) {
      next(error);
    }
  },
);

// Stage 7A deliberately leaves result verification and settlement unimplemented.
router.post('/payments/:paymentId/result', stub);

export default router;
