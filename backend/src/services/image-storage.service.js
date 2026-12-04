import crypto from 'node:crypto';
import path from 'node:path';
import { query } from '../database/pool.js';
import { HttpError } from '../utils/helpers.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const uploadDir = path.resolve(process.cwd(), 'uploads');

export async function storeImage(file) {
  if (!IMAGE_TYPES.has(file.mimetype)) {
    throw new HttpError(400, 'Only JPEG, PNG or WebP images are allowed');
  }

  const chunks = [];
  let size = 0;
  let tooLarge = false;
  for await (const chunk of file.file) {
    if (size + chunk.length > MAX_IMAGE_BYTES) {
      tooLarge = true;
      continue;
    }
    size += chunk.length;
    chunks.push(chunk);
  }
  if (tooLarge || file.file.truncated) throw new HttpError(413, 'Image is too large (max 5 MB)');
  if (size === 0) throw new HttpError(400, 'Image file is empty');

  const id = crypto.randomUUID();
  await query(
    'INSERT INTO uploaded_images (id, content_type, data) VALUES ($1, $2, $3)',
    [id, file.mimetype, Buffer.concat(chunks, size)]
  );
  return `/media/${id}`;
}

export async function getStoredImage(id) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) return null;
  const { rows } = await query(
    'SELECT content_type, data FROM uploaded_images WHERE id = $1',
    [id]
  );
  return rows[0] || null;
}
