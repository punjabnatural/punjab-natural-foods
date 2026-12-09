import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret-with-more-than-32-characters';

const [{ pool }, { redis }, { placeOrder }] = await Promise.all([
  import('../src/database/pool.js'),
  import('../src/redis/client.js'),
  import('../src/services/order.service.js'),
]);

const order = {
  id: 45,
  order_number: 'O-045',
  status: 'pending',
  created_at: '2026-01-01T00:00:00.000Z',
};

function checkoutInput(phone = '+92 300 1234567') {
  return {
    fullName: 'Test Customer',
    phone,
    address: '12 Test Street, Test Area',
    city: 'Lahore',
    items: [{ variantId: 1, quantity: 1 }],
  };
}

test('a repeated key for the same normalized phone returns the existing order without writes', async () => {
  const originalQuery = pool.query;
  const originalConnect = pool.connect;
  const originalRedis = {
    get: redis.get,
    set: redis.set,
    scan: redis.scan,
    del: redis.del,
  };
  const clientQueries = [];
  pool.query = async (text) => {
    if (text === 'SELECT key, value FROM settings') return { rows: [] };
    if (text === 'SELECT * FROM orders WHERE id = $1') return { rows: [order] };
    if (text.startsWith('SELECT oi.order_id')) return { rows: [] };
    throw new Error(`Unexpected query: ${text}`);
  };
  pool.connect = async () => ({
    async query(text) {
      clientQueries.push(text);
      if (text === 'BEGIN' || text === 'COMMIT') return { rows: [] };
      if (text.startsWith('SELECT pg_advisory_xact_lock')) return { rows: [] };
      if (text.startsWith('SELECT id FROM orders WHERE idempotency_key_hash')) return { rows: [{ id: order.id }] };
      throw new Error(`Unexpected transaction query: ${text}`);
    },
    release() {},
  });
  redis.get = async () => null;
  redis.set = async () => 'OK';
  redis.scan = async () => { throw new Error('Redis unavailable'); };
  redis.del = async () => { throw new Error('Redis unavailable'); };

  try {
    const first = await placeOrder(checkoutInput(), 'attempt-key-123');
    const replay = await placeOrder(checkoutInput('+923001234567'), 'attempt-key-123');
    assert.equal(first.order_number, replay.order_number);
    assert.equal(clientQueries.filter((sql) => sql === 'BEGIN').length, 2);
    assert.equal(clientQueries.some((sql) => sql.startsWith('INSERT INTO orders')), false);
  } finally {
    pool.query = originalQuery;
    pool.connect = originalConnect;
    Object.assign(redis, originalRedis);
  }
});

test('idempotency keys are validated when supplied', async () => {
  const { idempotencyKeySchema } = await import('../src/utils/schemas.js');
  assert.equal(idempotencyKeySchema.parse('  attempt-key-123  '), 'attempt-key-123');
  assert.equal(idempotencyKeySchema.safeParse('invalid key').success, false);
});
