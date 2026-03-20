import Redis from 'ioredis';
import { config } from './config.js';

let redisClient = null;

export function getRedis() {
  if (!redisClient) {
    // Upstash (rediss://) requires TLS; plain redis:// (local) does not
    const isTLS = config.REDIS_URL.startsWith('rediss://');
    redisClient = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: null, // Required for BullMQ
      lazyConnect: false,
      ...(isTLS && {
        tls: {
          rejectUnauthorized: false, // Upstash self-signed cert compatibility
        },
      }),
    });
    redisClient.on('connect', () => console.log('✅ Redis connected'));
    redisClient.on('error', (err) => console.error('❌ Redis error:', err.message));
  }
  return redisClient;
}

export default getRedis;
