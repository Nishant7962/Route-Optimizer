import { Router } from 'express';
import { prisma } from '../prisma/client.js';
import { getRedis } from '../core/redis.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// GET /share/:shareToken — public, no auth
router.get('/:shareToken', async (req, res, next) => {
  try {
    const redis = getRedis();
    const sessionId = await redis.get(`share:${req.params.shareToken}`);
    if (!sessionId) throw new AppError('Share link expired or invalid', 403, 'SHARE_TOKEN_EXPIRED');

    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');

    const stops = await prisma.deliveryStop.findMany({ where: { sessionId }, orderBy: { sequenceOrder: 'asc' } });
    const trucks = await prisma.truck.findMany({ where: { sessionId } });
    const optimization = await prisma.optimizationResult.findFirst({ where: { sessionId }, orderBy: { createdAt: 'desc' } });

    res.json({ session, stops, trucks, optimization });
  } catch (err) { next(err); }
});

export default router;
