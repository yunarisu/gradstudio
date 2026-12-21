import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  assertBodyObject,
  checkUnknownFields,
  rejectExtraQueryParams,
} from '../middleware/validate.js';
import {
  createPaymentAttempt,
  discoverPendingPayment,
  getPaymentForUser,
  processPaymentResult,
} from '../services/payments.service.js';

const router = Router();

router.get(
  '/bookings/:bookingId/payments',
  authenticate,
  requireRole('customer'),
  rejectExtraQueryParams(['kind']),
  async (req, res, next) => {
    try {
      const result = await discoverPendingPayment(req.params.bookingId, req.user, req.query.kind);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
);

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

function redirectPaymentReturn(_req, res) {
  res.set('Cache-Control', 'no-store');
  res.redirect(303, '/payments/return');
}

router.get('/payments/return', redirectPaymentReturn);
router.post('/payments/return', redirectPaymentReturn);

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

router.post(
  '/payments/:paymentId/result',
  authenticate,
  requireRole('customer'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['resultToken']);
      const result = await processPaymentResult(req.params.paymentId, req.user, body.resultToken);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },
);

export default router;
