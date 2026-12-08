import assert from 'node:assert/strict';
import test from 'node:test';
import { getCorsOrigins, requireNeonSsl } from '../src/config-helpers.js';

test('CORS origins accept trimmed singular, plural, and frontend URL settings', () => {
  assert.deepEqual(
    getCorsOrigins({
      isProd: true,
      corsOrigin: ' https://shop.example.com/ ',
      corsOrigins: ' https://www.example.com, https://shop.example.com ',
      frontendUrl: ' https://preview.example.com ',
    }),
    [
      'https://punjab-natural-foods.vercel.app',
      'https://shop.example.com',
      'https://www.example.com',
      'https://preview.example.com',
    ]
  );
});

test('CORS rejects invalid and non-HTTP frontend origins', () => {
  assert.throws(() => getCorsOrigins({ isProd: true, corsOrigin: 'not a URL' }), /invalid frontend origin/);
  assert.throws(() => getCorsOrigins({ isProd: true, frontendUrl: 'ftp://shop.example.com' }), /HTTP or HTTPS/);
});

test('Neon connection strings require SSL without changing other database URLs', () => {
  const neonUrl = requireNeonSsl('postgresql://user:pass@ep-test-pooler.us-east-2.aws.neon.tech/db');
  assert.equal(new URL(neonUrl).searchParams.get('sslmode'), 'require');

  const overriddenNeonUrl = requireNeonSsl('postgresql://user:pass@ep-test.neon.tech/db?sslmode=disable');
  assert.equal(new URL(overriddenNeonUrl).searchParams.get('sslmode'), 'require');

  const localUrl = requireNeonSsl('postgres://user:pass@localhost:5432/db');
  assert.equal(new URL(localUrl).searchParams.has('sslmode'), false);
});
