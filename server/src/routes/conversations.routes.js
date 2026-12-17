import { Router } from 'express';
import { pool } from '../db/pool.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  assertBodyObject,
  checkUnknownFields,
  rejectExtraQueryParams,
} from '../middleware/validate.js';
import {
  addConversationMessage,
  createConversation,
  getConversationForUser,
  listConversations,
} from '../services/conversations.service.js';

const router = Router();

router.get(
  '/conversations',
  authenticate,
  requireRole('customer', 'admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const items = await listConversations(pool, req.user);
      res.status(200).json({ items });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/conversations',
  authenticate,
  requireRole('customer'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['message', 'bookingRequest']);
      const conversation = await createConversation(req.user, body);
      res.status(201).json({ conversation });
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  '/conversations/:conversationId',
  authenticate,
  requireRole('customer', 'admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const conversation = await getConversationForUser(req.params.conversationId, req.user);
      res.status(200).json({ conversation });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/conversations/:conversationId/messages',
  authenticate,
  requireRole('customer', 'admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['text']);
      const conversation = await addConversationMessage(req.params.conversationId, req.user, body);
      res.status(201).json({ conversation });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
