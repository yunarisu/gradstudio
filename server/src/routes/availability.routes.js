import { Router } from 'express';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.get('/resources', stub);
router.post('/availability/check', stub);

export default router;
