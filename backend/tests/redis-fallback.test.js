import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret-with-more-than-32-characters';

const { redis, cached } = await import('../src/redis/client.js');

test('cached data falls back to its database loader when Redis is unavailable', async () => {
  const originalGet = redis.get;
  const originalSet = redis.set;
  let loads = 0;
  redis.get = async () => { throw new Error('Redis unavailable'); };
  redis.set = async () => { throw new Error('Redis unavailable'); };

  try {
    const result = await cached('test:key', 60, async () => {
      loads += 1;
      return { from: 'database' };
    });
    assert.deepEqual(result, { from: 'database' });
    assert.equal(loads, 1);
  } finally {
    redis.get = originalGet;
    redis.set = originalSet;
  }
});
