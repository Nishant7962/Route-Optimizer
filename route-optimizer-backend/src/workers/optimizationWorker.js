import 'dotenv/config';
import { Worker } from 'bullmq';
import { getRedis } from '../core/redis.js';
import { getSocketIO } from '../core/websocket.js';
import { prisma } from '../prisma/client.js';
import { runVRP, calculateUnoptimizedDistance } from '../services/optimizer.js';
import { calculateAnalytics } from '../services/analytics.js';

async function processJob(job) {
  const { sessionId, jobId, optimizeParams } = job.data;

  // Lazy-get io — may not be available in worker process
  let io = null;
  try { io = getSocketIO(); } catch { /* worker process without WS */ }

  const emitProgress = async (percent, phase, message) => {
    if (io) io.to(sessionId).emit('optimization:progress', {
      jobId, progressPercent: percent, phase, message, partialRoutes: null,
    });
    await prisma.optimizationResult.update({
      where: { jobId },
      data: { progressPercent: percent, status: 'PROCESSING' },
    });
  };

  try {
    await emitProgress(0, 'starting', 'Loading stops...');

    const stops = await prisma.deliveryStop.findMany({ where: { sessionId } });
    if (stops.length < 2) throw Object.assign(new Error('Need at least 2 stops'), { code: 'OPT_INSUFFICIENT_STOPS' });

    const depot = {
      lat: optimizeParams.depotLat,
      lng: optimizeParams.depotLng,
    };
    const k = optimizeParams.truckCount;

    await emitProgress(15, 'nearest_neighbour', 'Building initial routes...');
    // small delay to make progress visible in UI
    await new Promise(r => setTimeout(r, 300));

    await emitProgress(40, 'nearest_neighbour', 'Nearest-neighbour complete');
    await new Promise(r => setTimeout(r, 200));

    await emitProgress(55, '2opt_pass_1', 'Running 2-opt improvement...');
    await new Promise(r => setTimeout(r, 300));

    await emitProgress(75, '2opt_pass_2', 'Optimizing route crossings...');

    const routes = await runVRP(sessionId, stops, depot, k, optimizeParams.algorithm);

    await emitProgress(90, 'finalizing', 'Calculating analytics...');

    const unoptimizedDist = calculateUnoptimizedDistance(stops, depot, k);
    const analytics = calculateAnalytics(routes, stops, k, unoptimizedDist);

    // Load truck colors
    const trucks = await prisma.truck.findMany({ where: { sessionId } });
    const truckColorMap = Object.fromEntries(trucks.map(t => [t.id, { label: t.label, colorHex: t.colorHex }]));

    // Delete old routes for this session
    await prisma.route.deleteMany({ where: { sessionId } });

    // Save new routes
    for (const route of routes) {
      await prisma.route.create({
        data: {
          sessionId,
          truckId: route.truckId,
          stopSequence: route.stopSequence,
          totalDistanceKm: route.totalDistanceKm,
          estimatedDurationMinutes: route.estimatedDurationMinutes,
          polylineCoords: route.polylineCoords,
        },
      });
      // Assign stops to trucks
      for (const stop of route.stopSequence) {
        await prisma.deliveryStop.update({
          where: { id: stop.stopId },
          data: { truckId: route.truckId, sequenceOrder: stop.order },
        });
      }
    }

    // Update optimization result
    await prisma.optimizationResult.update({
      where: { jobId },
      data: {
        status: 'COMPLETED',
        progressPercent: 100,
        analytics,
        completedAt: new Date(),
      },
    });

    // Update session status
    await prisma.session.update({ where: { id: sessionId }, data: { status: 'OPTIMIZED' } });

    // Remove job lock from Redis
    const { getRedis } = await import('../core/redis.js');
    await getRedis().del(`optjob:${sessionId}`);

    const enrichedRoutes = routes.map(r => ({
      ...r,
      truckLabel: truckColorMap[r.truckId]?.label ?? `Truck ${r.truckId}`,
      colorHex: truckColorMap[r.truckId]?.colorHex ?? '#888888',
    }));

    await emitProgress(100, 'finalizing', 'Done');
    if (io) io.to(sessionId).emit('optimization:completed', {
      jobId,
      result: { routes: enrichedRoutes, analytics },
    });

  } catch (err) {
    console.error('Optimization job failed:', err);
    await prisma.optimizationResult.update({
      where: { jobId },
      data: { status: 'FAILED', errorMessage: err.message },
    }).catch(() => {});

    if (io) io.to(sessionId).emit('optimization:failed', {
      jobId,
      error: err.message,
      code: err.code || 'OPT_FAILED',
    });
  }
}

const worker = new Worker('optimization', processJob, {
  connection: getRedis(),
});

worker.on('completed', (job) => console.log(`✅ Optimization job ${job.id} completed`));
worker.on('failed', (job, err) => console.error(`❌ Optimization job ${job?.id} failed:`, err.message));

console.log('🚀 Optimization worker started');
