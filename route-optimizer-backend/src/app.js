import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { CORS_ORIGIN_LIST } from './core/config.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routers/auth.js';
import sessionsRouter from './routers/sessions.js';
import stopsRouter from './routers/stops.js';
import trucksRouter from './routers/trucks.js';
import geocodeRouter, { reverseGeocodeRouter } from './routers/geocode.js';
import optimizeRouter from './routers/optimize.js';
import shareRouter from './routers/share.js';

export function createApp() {
  const app = express();

  // ── CORS ──
  app.use(cors({
    origin: CORS_ORIGIN_LIST,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['*'],
    credentials: true,
  }));

  // ── Body parsing ──
  app.use(express.json());

  // ── Health check ──
  app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

  // ── API routes ──
  app.use('/v1/auth',              authRouter);
  app.use('/v1/sessions',          sessionsRouter);
  app.use('/v1/sessions/:sessionId/stops',  stopsRouter);
  app.use('/v1/sessions/:sessionId/trucks', trucksRouter);
  app.use('/v1/sessions/:sessionId',        optimizeRouter);
  app.use('/v1/geocode',           geocodeRouter);
  app.use('/v1/reverse-geocode',   reverseGeocodeRouter);
  app.use('/v1/share',             shareRouter);

  // ── 404 handler ──
  app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.path} not found`, code: 'NOT_FOUND', details: {} });
  });

  // ── Global error handler ──
  app.use(errorHandler);

  return app;
}
