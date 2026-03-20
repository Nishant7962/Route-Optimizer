import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../prisma/client.js';
import { requireAuth } from '../core/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { validate } from '../middleware/validate.js';
import { getOptimizationQueue } from '../workers/bullmq.js';
import { getRedis } from '../core/redis.js';
import { generateRoutePDF } from '../services/pdfExporter.js';

const router = Router({ mergeParams: true });

const optimizeSchema = z.object({
  algorithm: z.enum(['nearest_neighbour', 'nearest_neighbour_2opt', 'nearest_neighbour_3opt'])
             .default('nearest_neighbour_2opt'),
  truckCount: z.number().int().min(1).max(6),
  depotLat: z.number(),
  depotLng: z.number(),
  maxStopsPerTruck: z.number().int().nullable().optional(),
  optimizationGoal: z.enum(['minimize_total_distance', 'minimize_max_truck_distance', 'minimize_time'])
                   .default('minimize_total_distance'),
});

const exportSchema = z.object({
  includeMap: z.boolean().default(true),
  includeStopDetails: z.boolean().default(true),
  includeAnalytics: z.boolean().default(true),
});

const shareSchema = z.object({
  expiresInHours: z.number().int().min(1).max(720).default(24),
});

// POST /sessions/:sessionId/optimize
router.post('/optimize', requireAuth, validate(optimizeSchema), async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const redis = getRedis();

    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');

    const stopsCount = await prisma.deliveryStop.count({ where: { sessionId } });
    if (stopsCount < 2) throw new AppError('Need at least 2 stops to optimize', 422, 'OPT_INSUFFICIENT_STOPS');

    const existingJob = await redis.get(`optjob:${sessionId}`);
    if (existingJob) throw new AppError('Optimization already in progress', 409, 'OPT_JOB_ALREADY_RUNNING');

    const jobId = uuidv4();
    await prisma.optimizationResult.create({
      data: { sessionId, jobId, status: 'PENDING' },
    });
    await prisma.session.update({ where: { id: sessionId }, data: { status: 'OPTIMIZING' } });
    await redis.set(`optjob:${sessionId}`, jobId, 'EX', 3600);

    const queue = getOptimizationQueue();
    await queue.add('optimize', { sessionId, jobId, optimizeParams: req.body }, { jobId });

    res.status(202).json({
      jobId, sessionId, status: 'pending', estimatedDurationSeconds: 3,
      pollUrl: `/v1/sessions/${sessionId}/optimization/status`,
    });
  } catch (err) { next(err); }
});

// GET /sessions/:sessionId/optimization/status
router.get('/optimization/status', requireAuth, async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const opt = await prisma.optimizationResult.findFirst({
      where: { sessionId }, orderBy: { createdAt: 'desc' },
    });

    if (!opt) return res.json({ status: 'none', progressPercent: 0, message: 'No optimization run yet', result: null });

    const messageMap = {
      PENDING: 'Queued...', PROCESSING: 'Optimizing routes...',
      COMPLETED: 'Routes optimized!', FAILED: opt.errorMessage || 'Failed',
    };

    let result = null;
    if (opt.status === 'COMPLETED') {
      const routes = await prisma.route.findMany({ where: { sessionId } });
      const trucks = await prisma.truck.findMany({ where: { sessionId } });
      const truckMap = Object.fromEntries(trucks.map(t => [t.id, t]));
      result = {
        routes: routes.map(r => ({
          truckId: r.truckId,
          truckLabel: truckMap[r.truckId]?.label ?? `Truck ${r.truckId}`,
          colorHex: truckMap[r.truckId]?.colorHex ?? '#888',
          totalDistanceKm: r.totalDistanceKm,
          estimatedDurationMinutes: r.estimatedDurationMinutes,
          stopSequence: r.stopSequence,
          polylineCoords: r.polylineCoords,
        })),
        analytics: opt.analytics,
      };
    }

    res.json({
      jobId: opt.jobId, status: opt.status.toLowerCase(),
      progressPercent: opt.progressPercent, message: messageMap[opt.status], result,
    });
  } catch (err) { next(err); }
});

// GET /sessions/:sessionId/routes
router.get('/routes', requireAuth, async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');

    const routes = await prisma.route.findMany({ where: { sessionId }, orderBy: { truckId: 'asc' } });
    const trucks = await prisma.truck.findMany({ where: { sessionId } });
    const opt = await prisma.optimizationResult.findFirst({ where: { sessionId }, orderBy: { createdAt: 'desc' } });
    const truckMap = Object.fromEntries(trucks.map(t => [t.id, t]));

    res.json({
      sessionId, optimizationId: opt?.id ?? null,
      routes: routes.map(r => ({
        truckId: r.truckId,
        truckLabel: truckMap[r.truckId]?.label ?? `Truck ${r.truckId}`,
        colorHex: truckMap[r.truckId]?.colorHex ?? '#888',
        totalDistanceKm: r.totalDistanceKm,
        estimatedDurationMinutes: r.estimatedDurationMinutes,
        stopSequence: r.stopSequence,
        polylineCoords: r.polylineCoords,
      })),
      analytics: opt?.analytics ?? null,
    });
  } catch (err) { next(err); }
});

// POST /sessions/:sessionId/export/pdf
router.post('/export/pdf', requireAuth, validate(exportSchema), async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');

    const routes = await prisma.route.findMany({ where: { sessionId }, orderBy: { truckId: 'asc' } });
    const trucks = await prisma.truck.findMany({ where: { sessionId } });
    const opt = await prisma.optimizationResult.findFirst({ where: { sessionId }, orderBy: { createdAt: 'desc' } });
    const truckMap = Object.fromEntries(trucks.map(t => [t.id, t]));

    const enrichedRoutes = routes.map(r => ({
      truckId: r.truckId,
      truckLabel: truckMap[r.truckId]?.label ?? `Truck ${r.truckId}`,
      colorHex: truckMap[r.truckId]?.colorHex ?? '#888',
      totalDistanceKm: r.totalDistanceKm,
      estimatedDurationMinutes: r.estimatedDurationMinutes,
      stopSequence: r.stopSequence,
    }));

    const date = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="routes-${date}.pdf"`);

    const doc = generateRoutePDF(session, enrichedRoutes, opt?.analytics, req.body);
    doc.pipe(res);
    doc.end();
  } catch (err) { next(err); }
});

// POST /sessions/:sessionId/share
router.post('/share', requireAuth, validate(shareSchema), async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { expiresInHours } = req.body;
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) throw new AppError('Session not found', 404, 'SESSION_NOT_FOUND');

    const redis = getRedis();
    const { randomBytes } = await import('crypto');
    const shareToken = randomBytes(16).toString('hex');
    const ttlSeconds = expiresInHours * 3600;
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

    await redis.set(`share:${shareToken}`, sessionId, 'EX', ttlSeconds);

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    res.status(201).json({
      shareToken,
      shareUrl: `${clientUrl}/share/${shareToken}`,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (err) { next(err); }
});

export default router;
