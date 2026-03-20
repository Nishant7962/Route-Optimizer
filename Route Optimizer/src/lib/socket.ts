/**
 * Socket.IO client for real-time events
 * Manages connection lifecycle, reconnection, and typed event subscriptions.
 */

import { io, Socket } from 'socket.io-client';
import { getToken } from './api';

const SOCKET_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace('/v1', '')
  : 'http://localhost:8000';

let socket: Socket | null = null;

export function connectSocket(sessionId: string): Socket {
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    auth: { token: getToken() },
    query: { sessionId },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('🔌 Socket.IO connected:', socket?.id);
  });
  socket.on('disconnect', () => {
    console.log('🔌 Socket.IO disconnected');
  });
  socket.on('connect_error', (err) => {
    console.warn('⚠️ Socket connection error:', err.message);
  });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export function getSocket(): Socket | null {
  return socket;
}

// ── Event subscription helpers ────────────────────────────────────────────────

export function onOptimizationProgress(
  cb: (data: { jobId: string; progressPercent: number; phase: string; message: string }) => void
) {
  socket?.on('optimization:progress', cb);
  return () => socket?.off('optimization:progress', cb);
}

export function onOptimizationCompleted(
  cb: (data: { jobId: string; result: { routes: any[]; analytics: any } }) => void
) {
  socket?.on('optimization:completed', cb);
  return () => socket?.off('optimization:completed', cb);
}

export function onOptimizationFailed(
  cb: (data: { jobId: string; error: string; code: string }) => void
) {
  socket?.on('optimization:failed', cb);
  return () => socket?.off('optimization:failed', cb);
}

export function onTruckPositionUpdate(
  cb: (data: { truckId: number; lat: number; lng: number; speedKmh: number; etaMinutes: number | null }) => void
) {
  socket?.on('truck:position_update', cb);
  return () => socket?.off('truck:position_update', cb);
}

export function onStopStatusUpdated(
  cb: (data: { stopId: string; truckId: number; status: string; completedAt: string }) => void
) {
  socket?.on('stop:status_updated', cb);
  return () => socket?.off('stop:status_updated', cb);
}

export function onAnalyticsUpdated(
  cb: (data: { stopsCompleted: number; stopsRemaining: number; efficiencyPercent: number }) => void
) {
  socket?.on('analytics:updated', cb);
  return () => socket?.off('analytics:updated', cb);
}
