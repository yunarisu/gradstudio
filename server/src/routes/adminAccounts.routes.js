import { Router } from 'express';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.get('/admin-accounts', stub);
router.post('/admin-accounts', stub);

export default router;
