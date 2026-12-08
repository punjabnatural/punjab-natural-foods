import assert from 'node:assert/strict';
import test from 'node:test';
import { apiUrl, normalizeApiBaseUrl } from '../src/services/api-url.mjs';

test('API base URLs are trimmed and normalized without trailing slashes', () => {
  assert.equal(normalizeApiBaseUrl('  https://api.example.com///  ', 'NEXT_PUBLIC_API_URL', true), 'https://api.example.com');
  assert.equal(apiUrl('https://api.example.com/', '/api/orders'), 'https://api.example.com/api/orders');
});

test('production requires a configured backend URL instead of localhost', () => {
  assert.throws(() => normalizeApiBaseUrl('', 'NEXT_PUBLIC_API_URL', true), /Missing NEXT_PUBLIC_API_URL/);
  assert.equal(normalizeApiBaseUrl('', 'NEXT_PUBLIC_API_URL', false), 'http://localhost:4000');
});

test('API URL rejects non-origin paths and non-HTTP protocols', () => {
  assert.throws(() => normalizeApiBaseUrl('https://api.example.com/v1', 'API_URL', true), /without an API path/);
  assert.throws(() => normalizeApiBaseUrl('ftp://api.example.com', 'API_URL', true), /HTTP\(S\) backend origin/);
});
