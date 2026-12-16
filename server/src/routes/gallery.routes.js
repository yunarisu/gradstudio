import { Router } from 'express';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.post('/bookings/:bookingId/previews', stub);
router.get('/bookings/:bookingId/previews', stub);
router.get('/bookings/:bookingId/previews/:previewId/file', stub);
router.put('/bookings/:bookingId/selection', stub);

export default router;
