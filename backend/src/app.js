import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import fs from 'node:fs';
import { config } from './config.js';
import { redis } from './redis/client.js';
import { pool } from './database/pool.js';
import { publicRoutes, authRoutes, adminRoutes, mediaRoutes } from './routes/index.js';
import { uploadDir } from './controllers/admin.controller.js';
import { HttpError } from './utils/helpers.js';

export async function buildApp() {
  const app = Fastify({
    logger: config.isProd ? true : { level: 'warn' },
    trustProxy: config.isProd,
    bodyLimit: 1_048_576,
  });

  await app.register(helmet, { crossOriginResourcePolicy: { policy: 'cross-origin' } });
  await app.register(cors, {
    origin: config.corsOrigins,
    preflight: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Accept', 'Content-Type', 'Authorization', 'X-Requested-With', 'X-Receipt-Phone', 'Idempotency-Key'],
  });
  // Global limiter; sensitive routes set tighter per-route limits. Redis failures must not block API requests.
  await app.register(rateLimit, {
    global: true,
    max: 300,
    timeWindow: '1 minute',
    redis: redis.status === 'ready' ? redis : undefined,
    skipOnError: true,
    nameSpace: 'ph:rl:',
  });
  await app.register(jwt, { secret: config.jwtSecret, sign: { expiresIn: config.jwtExpiresIn } });
  await app.register(multipart, { limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

  fs.mkdirSync(uploadDir, { recursive: true });
  await app.register(fastifyStatic, { root: uploadDir, prefix: '/uploads/', decorateReply: false, maxAge: '7d' });

  app.server.keepAliveTimeout = 120000;
  app.server.headersTimeout = 121000;

  app.get('/health', { config: { rateLimit: false } }, async () => ({ status: 'ok' }));

  app.get('/health/deep', { config: { rateLimit: false } }, async (_request, reply) => {
    const check = async (operation) => {
      let timeout;
      try {
        await Promise.race([
          operation(),
          new Promise((_, reject) => {
            timeout = setTimeout(() => reject(new Error('Timed out after 3000ms')), 3000);
          }),
        ]);
        return { status: 'ok' };
      } catch (error) {
        return { status: 'error', error: error.message };
      } finally {
        clearTimeout(timeout);
      }
    };
    const [database, cache] = await Promise.all([
      check(() => pool.query({ text: 'SELECT 1', query_timeout: 3000 })),
      check(() => redis.ping()),
    ]);
    const healthy = database.status === 'ok' && cache.status === 'ok';
    if (!healthy) reply.code(503);
    return { status: healthy ? 'ok' : 'degraded', database, redis: cache };
  });

  await app.register(publicRoutes, { prefix: '/api' });
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(adminRoutes, { prefix: '/api/admin' });
  await app.register(mediaRoutes, { prefix: '/media' });

  app.setNotFoundHandler((req, reply) => reply.code(404).send({ error: 'Not found' }));

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof HttpError) return reply.code(err.statusCode).send({ error: err.message, details: err.details });
    if (err.statusCode === 429) return reply.code(429).send({ error: 'Too many requests. Please wait a moment and try again.' });
    if (err.code === 'FST_REQ_FILE_TOO_LARGE') return reply.code(413).send({ error: 'Image is too large (max 5 MB)' });
    if (err.validation || (err.statusCode && err.statusCode < 500)) return reply.code(err.statusCode || 400).send({ error: err.message });
    // PostgreSQL constraint violations -> friendly messages
    if (err.code === '23505') return reply.code(409).send({ error: 'That value already exists (duplicate name, SKU or code)' });
    if (err.code === '23503') return reply.code(409).send({ error: 'This record is referenced by other data' });
    if (err.code === '23514') return reply.code(400).send({ error: 'A value is outside the allowed range' });
    req.log.error(err);
    return reply.code(500).send({ error: 'Something went wrong. Please try again.' });
  });

  return app;
}
