import { buildApp } from './app.js';
import { config } from './config.js';
import { connectRedis, invalidate, invalidateCatalog, redis } from './redis/client.js';
import { pool } from './database/pool.js';
import { migrate } from './database/migrate.js';

await connectRedis();
await migrate();
await Promise.all([invalidateCatalog(), invalidate('ph:banners'), invalidate('ph:campaigns'), invalidate('ph:settings')]);
const app = await buildApp();

const shutdown = async (signal) => {
  app.log.info(`${signal} received, shutting down`);
  await app.close();
  await pool.end();
  redis.disconnect();
  process.exit(0);
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

try {
  await app.listen({ port: config.port, host: config.host });
  console.log(`Punjab Natural Foods API listening on http://localhost:${config.port}`);
} catch (err) {
  console.error(err);
  process.exit(1);
}
