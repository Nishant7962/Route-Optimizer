import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma/client.js';
import { requireAuth } from '../core/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { validate } from '../middleware/validate.js';

const router = Router({ mergeParams: true });

const updateTruckSchema = z.object({
  label: z.string().optional(),
  capacity: z.number().int().positive().optional(),
  status: z.enum(['IDLE', 'EN_ROUTE', 'COMPLETED']).optional(),
});

// GET /sessions/:sessionId/trucks
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const trucks = await prisma.truck.findMany({
      where: { sessionId: req.params.sessionId }, orderBy: { id: 'asc' },
    });
    res.json({ trucks });
  } catch (err) { next(err); }
});

// PATCH /sessions/:sessionId/trucks/:truckId
router.patch('/:truckId', requireAuth, validate(updateTruckSchema), async (req, res, next) => {
  try {
    const { sessionId, truckId } = req.params;
    const id = parseInt(truckId);
    const truck = await prisma.truck.findFirst({ where: { id, sessionId } });
    if (!truck) throw new AppError('Truck not found', 404, 'TRUCK_NOT_FOUND');
    const updated = await prisma.truck.update({
      where: { id_sessionId: { id, sessionId } }, data: req.body,
    });
    res.json(updated);
  } catch (err) { next(err); }
});

export default router;
