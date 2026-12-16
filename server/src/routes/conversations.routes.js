import { Router } from 'express';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.get('/conversations', stub);
router.post('/conversations', stub);
router.get('/conversations/:conversationId', stub);
router.post('/conversations/:conversationId/messages', stub);

export default router;
