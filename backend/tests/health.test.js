import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret-with-more-than-32-characters';

const [{ buildApp }, { pool }, { redis }] = await Promise.all([
  import('../src/app.js'),
  import('../src/database/pool.js'),
  import('../src/redis/client.js'),
]);

test('lightweight health does not query database or Redis', async (t) => {
  const originalQuery = pool.query;
  const originalPing = redis.ping;
  pool.query = async () => { throw new Error('database should not be queried'); };
  redis.ping = async () => { throw new Error('Redis should not be queried'); };
  const app = await buildApp();
  t.after(async () => {
    await app.close();
    pool.query = originalQuery;
    redis.ping = originalPing;
  });

  const response = await app.inject({ method: 'GET', url: '/health' });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: 'ok' });
  assert.equal(app.server.keepAliveTimeout, 120000);
  assert.equal(app.server.headersTimeout, 121000);
});

test('deep health reports database and Redis independently', async (t) => {
  const originalQuery = pool.query;
  const originalPing = redis.ping;
  pool.query = async () => ({ rows: [{ '?column?': 1 }] });
  redis.ping = async () => 'PONG';
  const app = await buildApp();
  t.after(async () => {
    await app.close();
    pool.query = originalQuery;
    redis.ping = originalPing;
  });

  const healthy = await app.inject({ method: 'GET', url: '/health/deep' });
  assert.equal(healthy.statusCode, 200);
  assert.deepEqual(healthy.json(), {
    status: 'ok',
    database: { status: 'ok' },
    redis: { status: 'ok' },
  });

  pool.query = async () => { throw new Error('Neon unavailable'); };
  const degraded = await app.inject({ method: 'GET', url: '/health/deep' });
  assert.equal(degraded.statusCode, 503);
  assert.equal(degraded.json().database.status, 'error');
  assert.equal(degraded.json().redis.status, 'ok');
});
