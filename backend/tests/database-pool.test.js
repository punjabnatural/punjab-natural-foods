import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret-with-more-than-32-characters';

const { pool, connectDatabase } = await import('../src/database/pool.js');

test('database startup retries transient connection errors with exponential backoff', async () => {
  const originalQuery = pool.query;
  const delays = [];
  let calls = 0;
  pool.query = async () => {
    calls += 1;
    if (calls < 3) throw new Error('simulated cold start');
    return { rows: [{ '?column?': 1 }] };
  };
  try {
    await connectDatabase({ wait: async (delay) => delays.push(delay) });
    assert.equal(calls, 3);
    assert.deepEqual(delays, [250, 500]);
  } finally {
    pool.query = originalQuery;
  }
});

test('database startup surfaces errors after the configured retry count', async () => {
  const originalQuery = pool.query;
  const delays = [];
  let calls = 0;
  pool.query = async () => {
    calls += 1;
    throw new Error('database unavailable');
  };
  try {
    await assert.rejects(
      connectDatabase({ wait: async (delay) => delays.push(delay) }),
      /database unavailable/
    );
    assert.equal(calls, 4);
    assert.deepEqual(delays, [250, 500, 1000]);
  } finally {
    pool.query = originalQuery;
  }
});
