import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { parseUpload } from '../middleware/upload.js';
import {
  assertBodyObject,
  checkUnknownFields,
  rejectExtraQueryParams,
} from '../middleware/validate.js';
import {
  assertUploadAllowed,
  createPreview,
  getPreviewFile,
  listPreviews,
  saveSelection,
} from '../services/gallery.service.js';

const router = Router();
router.post(
  '/bookings/:bookingId/previews',
  authenticate,
  requireRole('staff'),
  rejectExtraQueryParams([]),
  async (req, _res, next) => {
    try {
      await assertUploadAllowed(req.params.bookingId, req.user);
      next();
    } catch (error) {
      next(error);
    }
  },
  parseUpload,
  async (req, res, next) => {
    try {
      const preview = await createPreview(req.params.bookingId, req.user, req.file);
      res.status(201).json({ preview });
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/bookings/:bookingId/previews',
  authenticate,
  requireRole('customer', 'staff'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      res.status(200).json(await listPreviews(req.params.bookingId, req.user));
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  '/bookings/:bookingId/previews/:previewId/file',
  authenticate,
  requireRole('customer', 'staff'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const file = await getPreviewFile(req.params.bookingId, req.params.previewId, req.user);
      res
        .status(200)
        .set({
          'Content-Type': file.mimeType,
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        .send(file.buffer);
    } catch (error) {
      next(error);
    }
  },
);

router.put(
  '/bookings/:bookingId/selection',
  authenticate,
  requireRole('customer'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['previewIds']);
      const selection = await saveSelection(req.params.bookingId, req.user, body.previewIds);
      res.status(200).json({ selection });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
