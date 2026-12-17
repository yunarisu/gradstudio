import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  assertBodyObject,
  checkUnknownFields,
  rejectExtraQueryParams,
} from '../middleware/validate.js';
import {
  attachFinalLink,
  cancelBooking,
  createBooking,
  getBookingForUser,
  listBookings,
  rescheduleBooking,
} from '../services/bookings.service.js';
import { validationError } from '../utils/errors.js';

const router = Router();

router.post(
  '/bookings',
  authenticate,
  requireRole('admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['conversationId', 'proposalId']);
      const booking = await createBooking(body, req.user.role);
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  '/bookings',
  authenticate,
  requireRole('customer', 'admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const items = await listBookings(req.user);
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  '/bookings/:bookingId',
  authenticate,
  requireRole('customer', 'admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const booking = await getBookingForUser(req.params.bookingId, req.user);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  },
);

router.patch(
  '/bookings/:bookingId/schedule',
  authenticate,
  requireRole('admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['segments']);
      const booking = await rescheduleBooking(req.params.bookingId, body, req.user.role);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/bookings/:bookingId/cancel',
  authenticate,
  requireRole('admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      if (req.body !== undefined && Object.keys(req.body).length > 0) {
        throw validationError({}, 'Request body must be empty.');
      }
      const booking = await cancelBooking(req.params.bookingId, req.user.role);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  },
);

router.put(
  '/bookings/:bookingId/final-link',
  authenticate,
  requireRole('admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['url']);
      const booking = await attachFinalLink(req.params.bookingId, body, req.user.role);
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
