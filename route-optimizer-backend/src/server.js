import 'dotenv/config';
import http from 'http';
import { createApp } from './app.js';
import { initSocketIO } from './core/websocket.js';
import { getRedis } from './core/redis.js';
import { prisma } from './prisma/client.js';
import { config } from './core/config.js';

const app = createApp();
const httpServer = http.createServer(app);
initSocketIO(httpServer);

// Ensure DB + Redis are reachable before accepting traffic
async function start() {
  try {
    await prisma.$connect();
    console.log('✅ PostgreSQL connected');
    getRedis(); // trigger redis connection
    httpServer.listen(config.PORT, () => {
      console.log(`🚀 RouteOptimizer API running on http://localhost:${config.PORT}`);
      console.log(`   Health: http://localhost:${config.PORT}/health`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

start();
