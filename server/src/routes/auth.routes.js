import { Router } from 'express';
import { rejectExtraQueryParams } from '../middleware/validate.js';
import { login } from '../services/auth.service.js';

const router = Router();

router.post('/auth/login', rejectExtraQueryParams([]), async (req, res, next) => {
  try {
    const result = await login(req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
