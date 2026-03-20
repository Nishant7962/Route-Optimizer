import { Router } from 'express';
import { signToken } from '../core/auth.js';
import { z } from 'zod';

const router = Router();

const tokenSchema = z.object({
  clientId: z.string().min(1),
});

router.post('/token', (req, res) => {
  const result = tokenSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(422).json({ error: 'clientId required', code: 'VALIDATION_ERROR', details: {} });
  }
  const accessToken = signToken({ sub: 'dev-user', clientId: result.data.clientId });
  res.json({
    accessToken,
    tokenType: 'bearer',
    expiresIn: 86400,
  });
});

export default router;
