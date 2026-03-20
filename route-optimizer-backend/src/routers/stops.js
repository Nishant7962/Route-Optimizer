import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma/client.js';
import { requireAuth } from '../core/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { validate } from '../middleware/validate.js';
import { geocode } from '../services/geocoder.js';

const router = Router({ mergeParams: true });

const SAMPLE_STOPS = [
  { address: 'Shivajinagar Bus Stand, Pune', lat: 18.5308, lng: 73.8475 },
  { address: 'FC Road, Pune',                lat: 18.5236, lng: 73.8478 },
  { address: 'Koregaon Park, Pune',          lat: 18.5362, lng: 73.8938 },
  { address: 'Viman Nagar, Pune',            lat: 18.5679, lng: 73.9143 },
  { address: 'Hadapsar, Pune',               lat: 18.4965, lng: 73.9245 },
  { address: 'Kothrud, Pune',                lat: 18.5074, lng: 73.8077 },
  { address: 'Hinjewadi Phase 1, Pune',      lat: 18.5913, lng: 73.7389 },
  { address: 'Baner Road, Pune',             lat: 18.5590, lng: 73.7868 },
  { address: 'Aundh, Pune',                  lat: 18.5590, lng: 73.8070 },
  { address: 'Wakad, Pune',                  lat: 18.5990, lng: 73.7602 },
  { address: 'Magarpatta City, Pune',        lat: 18.5124, lng: 73.9279 },
  { address: 'Camp Area, Pune',              lat: 18.5204, lng: 73.8828 },
  { address: 'Deccan Gymkhana, Pune',        lat: 18.5173, lng: 73.8398 },
  { address: 'Katraj, Pune',                 lat: 18.4529, lng: 73.8648 },
  { address: 'Pimpri, Pune',                 lat: 18.6276, lng: 73.7997 },
];

const createStopSchema = z.object({
  address: z.string().min(1),
  lat: z.number().optional(),
  lng: z.number().optional(),
  truckId: z.number().int().min(1).max(6).optional(),
});

const updateStopSchema = z.object({
  address: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  truckId: z.number().int().min(1).max(6).optional(),
  status: z.enum(['PENDING', 'COMPLETED', 'SKIPPED']).optional(),
});

const reorderSchema = z.object({
  stopIds: z.array(z.string().uuid()).min(1),
});

// GET /sessions/:sessionId/stops
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { truckId, status } = req.query;
    const where = { sessionId };
    if (truckId) where.truckId = parseInt(truckId);
    if (status) where.status = status.toUpperCase();
    const stops = await prisma.deliveryStop.findMany({ where, orderBy: { sequenceOrder: 'asc' } });
    res.json({ stops, total: stops.length });
  } catch (err) { next(err); }
});

// GET /sessions/:sessionId/stops/samples
router.get('/samples', async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');

    const stops = await Promise.all(
      SAMPLE_STOPS.map((s, i) =>
        prisma.deliveryStop.create({
          data: {
            sessionId,
            address: s.address,
            lat: s.lat,
            lng: s.lng,
            sequenceOrder: i + 1,
            truckId: Math.ceil((i + 1) / 5),
          },
        })
      )
    );

    // Update depot to Pune Railway Station
    await prisma.session.update({
      where: { id: sessionId },
      data: { depotAddress: 'Pune Railway Station', depotLat: 18.5281, depotLng: 73.8745 },
    });

    res.status(201).json({ stops, message: '15 sample stops loaded' });
  } catch (err) { next(err); }
});

// POST /sessions/:sessionId/stops
router.post('/', requireAuth, validate(createStopSchema), async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    let { address, lat, lng, truckId } = req.body;

    if (!lat || !lng) {
      const geo = await geocode(address);
      lat = geo.lat;
      lng = geo.lng;
      address = geo.formattedAddress || address;
    }

    const count = await prisma.deliveryStop.count({ where: { sessionId } });
    const stop = await prisma.deliveryStop.create({
      data: { sessionId, address, lat, lng, truckId: truckId || null, sequenceOrder: count + 1 },
    });
    res.status(201).json(stop);
  } catch (err) { next(err); }
});

// PUT /sessions/:sessionId/stops/reorder  (must come before /:stopId routes)
router.put('/reorder', requireAuth, validate(reorderSchema), async (req, res, next) => {
  try {
    const { stopIds } = req.body;
    await Promise.all(
      stopIds.map((id, idx) =>
        prisma.deliveryStop.update({ where: { id }, data: { sequenceOrder: idx + 1 } })
      )
    );
    res.json({ message: 'Reorder successful', updatedCount: stopIds.length });
  } catch (err) { next(err); }
});

// PUT /sessions/:sessionId/stops/:stopId
router.put('/:stopId', requireAuth, validate(updateStopSchema), async (req, res, next) => {
  try {
    const { sessionId, stopId } = req.params;
    const stop = await prisma.deliveryStop.findFirst({ where: { id: stopId, sessionId } });
    if (!stop) throw new AppError('Stop not found', 404, 'STOP_NOT_FOUND');
    const updated = await prisma.deliveryStop.update({ where: { id: stopId }, data: req.body });
    res.json(updated);
  } catch (err) { next(err); }
});

// DELETE /sessions/:sessionId/stops/:stopId
router.delete('/:stopId', requireAuth, async (req, res, next) => {
  try {
    const { sessionId, stopId } = req.params;
    const stop = await prisma.deliveryStop.findFirst({ where: { id: stopId, sessionId } });
    if (!stop) throw new AppError('Stop not found', 404, 'STOP_NOT_FOUND');
    await prisma.deliveryStop.delete({ where: { id: stopId } });
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;
