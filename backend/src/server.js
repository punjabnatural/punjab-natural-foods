import { buildApp } from './app.js';
import { config } from './config.js';
import { closeRedis, connectRedis, invalidate, invalidateCatalog } from './redis/client.js';
import { connectDatabase, pool } from './database/pool.js';
import { migrate } from './database/migrate.js';

await connectRedis();
await connectDatabase();
await migrate();
await Promise.all([invalidateCatalog(), invalidate('ph:banners'), invalidate('ph:campaigns'), invalidate('ph:settings')]);
const app = await buildApp();

let shuttingDown = false;
const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  app.log.info(`${signal} received, shutting down`);
  try {
    await app.close();
  } catch (err) {
    app.log.error(err, 'Could not stop accepting requests cleanly');
    process.exitCode = 1;
  }
  try {
    await pool.end();
  } catch (err) {
    app.log.error(err, 'Could not close the PostgreSQL pool cleanly');
    process.exitCode = 1;
  }
  await closeRedis();
};
process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

try {
  await app.listen({ port: config.port, host: config.host });
  console.log(`Punjab Natural Foods API listening on http://localhost:${config.port}`);
} catch (err) {
  console.error(err);
  process.exit(1);
}
