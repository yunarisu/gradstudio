import { Router } from 'express';
import { notImplemented } from '../utils/errors.js';

const router = Router();
const stub = (_req, _res, next) => next(notImplemented());

router.post('/conversations/:conversationId/proposals', stub);
router.post('/conversations/:conversationId/proposals/:proposalId/decision', stub);

export default router;
