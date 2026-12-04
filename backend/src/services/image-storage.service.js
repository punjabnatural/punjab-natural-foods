import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { v2 as cloudinary } from 'cloudinary';
import { config } from '../config.js';
import { HttpError } from '../utils/helpers.js';

export const uploadDir = path.resolve(process.cwd(), 'uploads');

if (config.cloudinary) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

async function uploadToCloudinary(file) {
  const resultPromise = new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'punjab-natural-foods', resource_type: 'image' },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    pipeline(file.file, stream).catch(reject);
  });
  const result = await resultPromise;
  if (!result?.public_id) throw new Error('Cloudinary upload completed without returning an asset ID');
  if (file.file.truncated) {
    await cloudinary.uploader.destroy(result.public_id);
    throw new HttpError(413, 'Image is too large (max 5 MB)');
  }
  return cloudinary.url(result.public_id, {
    secure: true,
    quality: 'auto',
    fetch_format: 'auto',
  });
}

async function uploadLocally(file, extension) {
  fs.mkdirSync(uploadDir, { recursive: true });
  const name = `${crypto.randomUUID()}${extension}`;
  await pipeline(file.file, fs.createWriteStream(path.join(uploadDir, name)));
  if (file.file.truncated) {
    await fs.promises.unlink(path.join(uploadDir, name));
    throw new HttpError(413, 'Image is too large (max 5 MB)');
  }
  return `/uploads/${name}`;
}

export async function storeImage(file, extension) {
  if (config.cloudinary) return uploadToCloudinary(file);
  if (config.isProd) {
    throw new HttpError(503, 'Persistent image storage is not configured. Contact the store administrator.');
  }
  return uploadLocally(file, extension);
}
