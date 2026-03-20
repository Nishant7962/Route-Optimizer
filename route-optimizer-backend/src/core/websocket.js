import { Server } from 'socket.io';
import { CORS_ORIGIN_LIST } from './config.js';
import { verifyToken } from './auth.js';

let io = null;

export function initSocketIO(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: CORS_ORIGIN_LIST,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Authentication required'));
    const payload = verifyToken(token);
    if (!payload) return next(new Error('Invalid token'));
    socket.user = payload;
    next();
  });

  io.on('connection', async (socket) => {
    const sessionId = socket.handshake.query?.sessionId;
    if (sessionId) {
      socket.join(sessionId);
      console.log(`🔌 Socket ${socket.id} joined room: ${sessionId}`);
    }

    socket.on('stop:mark_complete', async ({ stopId, truckId }) => {
      try {
        const { prisma } = await import('../prisma/client.js');
        const stop = await prisma.deliveryStop.update({
          where: { id: stopId },
          data: { status: 'COMPLETED' },
        });

        io.to(sessionId).emit('stop:status_updated', {
          stopId,
          truckId,
          status: 'completed',
          completedAt: new Date().toISOString(),
        });

        // Recalculate remaining analytics
        const allStops = await prisma.deliveryStop.findMany({ where: { sessionId } });
        const completed = allStops.filter(s => s.status === 'COMPLETED').length;
        const remaining = allStops.length - completed;
        io.to(sessionId).emit('analytics:updated', {
          stopsCompleted: completed,
          stopsRemaining: remaining,
          efficiencyPercent: Math.round((completed / allStops.length) * 100),
          trucksCompleted: 0,
        });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('truck:position_report', async ({ truckId, lat, lng, speedKmh }) => {
      try {
        const { prisma } = await import('../prisma/client.js');
        const { getRedis } = await import('./redis.js');
        const redis = getRedis();

        await prisma.truck.update({
          where: { id_sessionId: { id: truckId, sessionId } },
          data: { currentLat: lat, currentLng: lng },
        });

        await redis.set(
          `truck_pos:${sessionId}:${truckId}`,
          JSON.stringify({ lat, lng }),
          'EX', 300
        );

        io.to(sessionId).emit('truck:position_update', {
          truckId, lat, lng, speedKmh,
          currentStopIndex: 0,
          nextStopId: null,
          etaMinutes: null,
        });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket ${socket.id} disconnected`);
    });
  });

  return io;
}

export function getSocketIO() {
  if (!io) throw new Error('Socket.IO not initialized');
  return io;
}
