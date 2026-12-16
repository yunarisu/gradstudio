import { Router } from 'express';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.get('/jobs', stub);
router.patch('/jobs/:jobId', stub);

export default router;
