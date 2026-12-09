import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchWithRetry } from '../src/services/api-url.mjs';

test('checkout POST retries network errors with an idempotency key and exponential delays', async () => {
  let calls = 0;
  const delays = [];
  const retryEvents = [];
  const response = await fetchWithRetry('/api/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': 'attempt-key' },
  }, {
    fetchImpl: async () => {
      calls += 1;
      if (calls < 4) throw new TypeError('network reset');
      return new Response('created', { status: 201 });
    },
    sleepImpl: async (delay) => delays.push(delay),
    onRetry: (event) => retryEvents.push(event),
    timeoutMs: 100,
  });

  assert.equal(response.status, 201);
  assert.equal(calls, 4);
  assert.deepEqual(delays, [1000, 2000, 4000]);
  assert.deepEqual(retryEvents.map(({ retry }) => retry), [1, 2, 3]);
});

test('non-idempotent POST without an idempotency key is never retried', async () => {
  let calls = 0;
  await assert.rejects(fetchWithRetry('/api/orders', {
    method: 'POST',
    body: '{}',
  }, {
    fetchImpl: async () => {
      calls += 1;
      throw new TypeError('network reset');
    },
    sleepImpl: async () => assert.fail('unexpected retry'),
    timeoutMs: 100,
  }), /network reset/);
  assert.equal(calls, 1);
});

test('only gateway 502, 503, and 504 responses are retried; client errors are not', async () => {
  let calls = 0;
  const response = await fetchWithRetry('/api/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': 'attempt-key' },
  }, {
    fetchImpl: async () => {
      calls += 1;
      return new Response('invalid order', { status: 400 });
    },
    sleepImpl: async () => assert.fail('4xx responses must not retry'),
    timeoutMs: 100,
  });
  assert.equal(response.status, 400);
  assert.equal(calls, 1);

  calls = 0;
  const retried = await fetchWithRetry('/api/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': 'attempt-key' },
  }, {
    fetchImpl: async () => {
      calls += 1;
      return new Response('waking', { status: calls < 2 ? 503 : 201 });
    },
    sleepImpl: async (delay) => assert.equal(delay, 1000),
    timeoutMs: 100,
  });
  assert.equal(retried.status, 201);
  assert.equal(calls, 2);
});

test('request timeout aborts the attempt and retries it', async () => {
  let calls = 0;
  const response = await fetchWithRetry('/api/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': 'attempt-key' },
  }, {
    fetchImpl: (_url, { signal }) => new Promise((resolve, reject) => {
      calls += 1;
      if (calls === 4) {
        resolve(new Response('created', { status: 201 }));
        return;
      }
      signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    }),
    sleepImpl: async () => {},
    timeoutMs: 5,
  });
  assert.equal(response.status, 201);
  assert.equal(calls, 4);
});
