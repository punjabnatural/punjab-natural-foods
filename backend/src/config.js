import 'dotenv/config';
import { getCorsOrigins, requireNeonSsl } from './config-helpers.js';

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required environment variable: ${name}`);
  return v.trim();
}

const isProd = process.env.NODE_ENV === 'production';
const corsOrigins = getCorsOrigins({
  isProd,
  corsOrigin: process.env.CORS_ORIGIN,
  corsOrigins: process.env.CORS_ORIGINS,
  frontendUrl: process.env.FRONTEND_URL,
});
const jwtSecret = required('JWT_SECRET');
if (isProd && (jwtSecret.length < 32 || jwtSecret.startsWith('change-me'))) {
  throw new Error('JWT_SECRET must be a long random value in production');
}

export const config = {
  isProd,
  port: Number(process.env.PORT || 4000),
  host: process.env.HOST || '0.0.0.0',
  databaseUrl: requireNeonSsl(required('DATABASE_URL')),
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  cacheTtl: Number(process.env.CACHE_TTL_SECONDS || 60),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigins: [...new Set(corsOrigins)],
  adminName: process.env.ADMIN_NAME?.trim() || 'Store Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@punjabnaturalfoods.com',
  adminPassword: process.env.ADMIN_PASSWORD,
};
