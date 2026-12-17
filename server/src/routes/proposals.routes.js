import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  assertBodyObject,
  checkUnknownFields,
  rejectExtraQueryParams,
} from '../middleware/validate.js';
import { createProposal, decideProposal } from '../services/proposals.service.js';

const router = Router();

router.post(
  '/conversations/:conversationId/proposals',
  authenticate,
  requireRole('admin'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['packageId', 'extraIds', 'segments']);
      const conversation = await createProposal(req.params.conversationId, body);
      res.status(201).json({ conversation });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  '/conversations/:conversationId/proposals/:proposalId/decision',
  authenticate,
  requireRole('customer'),
  rejectExtraQueryParams([]),
  async (req, res, next) => {
    try {
      const body = assertBodyObject(req.body);
      checkUnknownFields(body, ['decision']);
      const conversation = await decideProposal(
        req.params.conversationId,
        req.params.proposalId,
        req.user,
        body,
      );
      res.status(200).json({ conversation });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
