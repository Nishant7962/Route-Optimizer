import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma/client.js';
import { requireAuth } from '../core/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const TRUCK_COLORS = {
  1: '#F59E0B', 2: '#60A5FA', 3: '#F87171',
  4: '#A78BFA', 5: '#34D399', 6: '#F472B6',
};

const createSessionSchema = z.object({
  name: z.string().optional(),
  depotAddress: z.string().min(1),
  depotLat: z.number().min(-90).max(90),
  depotLng: z.number().min(-180).max(180),
  truckCount: z.number().int().min(1).max(6).default(3),
});

const updateSessionSchema = z.object({
  name: z.string().optional(),
  truckCount: z.number().int().min(1).max(6).optional(),
  depotLat: z.number().optional(),
  depotLng: z.number().optional(),
  depotAddress: z.string().optional(),
});

async function createDefaultTrucks(sessionId, count) {
  for (let i = 1; i <= count; i++) {
    await prisma.truck.create({
      data: {
        id: i, sessionId,
        label: `Truck ${i}`,
        colorHex: TRUCK_COLORS[i] || '#888888',
      },
    });
  }
}

// POST /sessions
router.post('/', requireAuth, validate(createSessionSchema), async (req, res, next) => {
  try {
    const { name, depotAddress, depotLat, depotLng, truckCount } = req.body;
    const session = await prisma.session.create({
      data: { name, depotAddress, depotLat, depotLng, truckCount },
    });
    await createDefaultTrucks(session.id, truckCount);
    res.status(201).json({
      sessionId: session.id, status: session.status.toLowerCase(), createdAt: session.createdAt,
    });
  } catch (err) { next(err); }
});

// GET /sessions/:sessionId
router.get('/:sessionId', requireAuth, async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');

    const stops = await prisma.deliveryStop.findMany({
      where: { sessionId }, orderBy: { sequenceOrder: 'asc' },
    });
    const trucks = await prisma.truck.findMany({ where: { sessionId }, orderBy: { id: 'asc' } });
    const optimization = await prisma.optimizationResult.findFirst({
      where: { sessionId }, orderBy: { createdAt: 'desc' },
    });

    res.json({ session, stops, trucks, optimization });
  } catch (err) { next(err); }
});

// PATCH /sessions/:sessionId
router.patch('/:sessionId', requireAuth, validate(updateSessionSchema), async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const existing = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!existing) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');

    const { truckCount, ...rest } = req.body;
    const updates = { ...rest };
    if (truckCount !== undefined) updates.truckCount = truckCount;

    const session = await prisma.session.update({ where: { id: sessionId }, data: updates });

    // Add/remove trucks if count changed
    if (truckCount !== undefined && truckCount !== existing.truckCount) {
      const currentTrucks = await prisma.truck.findMany({ where: { sessionId } });
      const currentCount = currentTrucks.length;
      if (truckCount > currentCount) {
        for (let i = currentCount + 1; i <= truckCount; i++) {
          await prisma.truck.create({
            data: { id: i, sessionId, label: `Truck ${i}`, colorHex: TRUCK_COLORS[i] || '#888' },
          });
        }
      } else if (truckCount < currentCount) {
        for (let i = currentCount; i > truckCount; i--) {
          await prisma.truck.delete({ where: { id_sessionId: { id: i, sessionId } } }).catch(() => {});
        }
      }
    }
    res.json(session);
  } catch (err) { next(err); }
});

// DELETE /sessions/:sessionId
router.delete('/:sessionId', requireAuth, async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');
    await prisma.session.delete({ where: { id: sessionId } });
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
