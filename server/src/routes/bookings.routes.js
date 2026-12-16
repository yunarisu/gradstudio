import { Router } from 'express';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.post('/bookings', stub);
router.get('/bookings', stub);
router.get('/bookings/:bookingId', stub);
router.patch('/bookings/:bookingId/schedule', stub);
router.post('/bookings/:bookingId/cancel', stub);
router.put('/bookings/:bookingId/final-link', stub);

export default router;
