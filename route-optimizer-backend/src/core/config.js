import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL:           z.string().min(1),
  REDIS_URL:              z.string().default('redis://localhost:6379'),
  JWT_SECRET:             z.string().min(8),
  JWT_EXPIRES_IN:         z.string().default('24h'),
  PORT:                   z.coerce.number().default(8000),
  NOMINATIM_USER_AGENT:   z.string().default('RouteOptimizer/1.0 (admin@example.com)'),
  AVG_SPEED_KMH:          z.coerce.number().default(30),
  CLIENT_URL:             z.string().default('http://localhost:5173'),
  CORS_ORIGINS:           z.string().default('http://localhost:5173,http://localhost:5174'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;
export const CORS_ORIGIN_LIST = config.CORS_ORIGINS.split(',').map(s => s.trim());
