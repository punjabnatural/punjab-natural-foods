import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import test from 'node:test';
import { categorySchema } from '../src/utils/schemas.js';

test('category schema accepts a Neon-backed image URL and clearing it', () => {
  const base = { name: 'Honey', description: 'Raw honey', isActive: true };
  assert.equal(categorySchema.parse({ ...base, imageUrl: '/media/9e3c1352-b00b-4d23-9c3f-502f22c8f3b1' }).imageUrl, '/media/9e3c1352-b00b-4d23-9c3f-502f22c8f3b1');
  assert.equal(categorySchema.parse({ ...base, imageUrl: null }).imageUrl, null);
});

test('uploaded images are persisted to PostgreSQL and can be retrieved', async () => {
  const originalEnv = {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
  };
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = 'postgres://test:test@localhost/test';
  process.env.JWT_SECRET = 'test-secret-with-more-than-32-characters';

  try {
    const { pool } = await import('../src/database/pool.js');
    const { storeImage, getStoredImage } = await import('../src/services/image-storage.service.js');
    const { getImage } = await import('../src/controllers/media.controller.js');
    const originalQuery = pool.query;
    const images = new Map();
    pool.query = async (sql, params) => {
      if (sql.startsWith('INSERT INTO uploaded_images')) {
        images.set(params[0], { content_type: params[1], data: params[2] });
        return { rows: [] };
      }
      if (sql.startsWith('SELECT content_type, data FROM uploaded_images')) {
        const image = images.get(params[0]);
        return { rows: image ? [image] : [] };
      }
      throw new Error(`Unexpected query: ${sql}`);
    };

    try {
      const bytes = Buffer.from('persisted-image');
      const url = await storeImage({ mimetype: 'image/png', file: Readable.from([bytes]) });
      assert.match(url, /^\/media\/[0-9a-f-]{36}$/);
      const image = await getStoredImage(url.slice('/media/'.length));
      assert.equal(image.content_type, 'image/png');
      assert.deepEqual(image.data, bytes);
      const headers = {};
      const reply = {
        header(name, value) { headers[name] = value; return this; },
        send(data) { return data; },
      };
      assert.deepEqual(await getImage({ params: { id: url.slice('/media/'.length) } }, reply), bytes);
      assert.equal(headers['Content-Type'], 'image/png');
      assert.equal(headers['Cache-Control'], 'public, max-age=31536000, immutable');
      assert.equal(await getStoredImage('not-a-uuid'), null);
      await assert.rejects(
        storeImage({ mimetype: 'image/jpeg', file: Readable.from([Buffer.alloc(5 * 1024 * 1024 + 1)]) }),
        (error) => error.statusCode === 413
      );
      assert.equal(images.size, 1);
    } finally {
      pool.query = originalQuery;
    }
  } finally {
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
