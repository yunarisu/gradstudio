import { Router } from 'express';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.post('/bookings/:bookingId/payments', stub);
router.get('/payments/:paymentId', stub);
router.post('/payments/:paymentId/result', stub);

export default router;
