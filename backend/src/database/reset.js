import { pool } from './pool.js';
import { seed } from './seed.js';
import { redis, connectRedis } from '../redis/client.js';
import { config } from '../config.js';

/** DEV ONLY: drops every table and rebuilds the schema + sample data. Refuses to run in production. */
if (config.isProd) {
  console.error('Refusing to reset the database in production.');
  process.exit(1);
}

try {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  console.log('schema dropped');
  await seed();
  await connectRedis();
  await redis.flushdb().catch(() => {});
  console.log('database reset complete');
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await pool.end();
  redis.disconnect();
}
