import { Router } from 'express';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.post('/auth/login', stub);

export default router;
