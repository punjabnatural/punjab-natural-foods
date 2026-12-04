import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';
import { categorySchema } from '../src/utils/schemas.js';

test('category schema accepts a durable image URL and clearing it', () => {
  const base = { name: 'Honey', description: 'Raw honey', isActive: true };
  assert.equal(categorySchema.parse({ ...base, imageUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg' }).imageUrl, 'https://res.cloudinary.com/demo/image/upload/sample.jpg');
  assert.equal(categorySchema.parse({ ...base, imageUrl: null }).imageUrl, null);
});

test('production image uploads fail explicitly when Cloudinary is not configured', async () => {
  const originalEnv = {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  };
  process.env.NODE_ENV = 'production';
  process.env.DATABASE_URL = 'postgres://test:test@localhost/test';
  process.env.JWT_SECRET = 'test-secret-with-more-than-32-characters';
  delete process.env.CLOUDINARY_CLOUD_NAME;
  delete process.env.CLOUDINARY_API_KEY;
  delete process.env.CLOUDINARY_API_SECRET;

  try {
    const { storeImage } = await import('../src/services/image-storage.service.js?production-no-cloudinary');
    await assert.rejects(
      storeImage({ file: Readable.from(['image']) }, '.jpg'),
      (error) => error.statusCode === 503 && /Persistent image storage/.test(error.message)
    );
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
