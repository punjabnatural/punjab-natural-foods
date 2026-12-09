import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret-with-more-than-32-characters';
process.env.CORS_ORIGIN = ' https://shop.example.com/ ';
process.env.FRONTEND_URL = ' https://store.example.com ';

const { buildApp } = await import('../src/app.js');

test('CORS preflight returns the configured origin, methods, and headers', async (t) => {
  const app = await buildApp();
  t.after(() => app.close());

  const response = await app.inject({
    method: 'OPTIONS',
    url: '/api/orders',
    headers: {
      origin: 'https://shop.example.com',
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'content-type, authorization, x-receipt-phone, idempotency-key',
    },
  });

  assert.equal(response.statusCode, 204);
  assert.equal(response.headers['access-control-allow-origin'], 'https://shop.example.com');
  assert.match(response.headers['access-control-allow-methods'], /POST/);
  const allowedHeaders = response.headers['access-control-allow-headers'].toLowerCase();
  assert.match(allowedHeaders, /content-type/);
  assert.match(allowedHeaders, /authorization/);
  assert.match(allowedHeaders, /x-receipt-phone/);
  assert.match(allowedHeaders, /idempotency-key/);
});

test('CORS preflight does not allow an unconfigured origin', async (t) => {
  const app = await buildApp();
  t.after(() => app.close());

  const response = await app.inject({
    method: 'OPTIONS',
    url: '/api/orders',
    headers: {
      origin: 'https://untrusted.example.com',
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'content-type',
    },
  });

  assert.equal(response.headers['access-control-allow-origin'], undefined);
});
