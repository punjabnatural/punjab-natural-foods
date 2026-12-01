import Redis from 'ioredis';
import { config } from '../config.js';

export const redis = new Redis(config.redisUrl, {
  maxRetriesPerRequest: 2,
  lazyConnect: true,
  enableOfflineQueue: false,
});

let warned = false;
redis.on('error', (err) => {
  if (!warned) {
    console.warn('[redis] connection problem, caching disabled until it recovers:', err.message);
    warned = true;
  }
});
redis.on('ready', () => { warned = false; });

export async function connectRedis() {
  try { await redis.connect(); } catch { /* app keeps working without cache */ }
}

/**
 * Read-through cache. Falls back to the loader if Redis is down,
 * so Redis is a performance layer only and never the source of truth.
 */
export async function cached(key, ttl, loader) {
  try {
    const hit = await redis.get(key);
    if (hit) return JSON.parse(hit);
  } catch { /* ignore */ }
  const value = await loader();
  try { await redis.set(key, JSON.stringify(value), 'EX', ttl); } catch { /* ignore */ }
  return value;
}

/** Delete all keys matching a prefix (SCAN based, safe for production). */
export async function invalidate(prefix) {
  try {
    let cursor = '0';
    do {
      const [next, keys] = await redis.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 200);
      cursor = next;
      if (keys.length) await redis.del(...keys);
    } while (cursor !== '0');
  } catch { /* ignore */ }
}

export const CACHE = {
  catalog: 'ph:catalog:',
  product: 'ph:product:',
  categories: 'ph:categories',
  home: 'ph:home',
};

export async function invalidateCatalog() {
  await Promise.all([invalidate(CACHE.catalog), invalidate(CACHE.product), invalidate(CACHE.categories), invalidate(CACHE.home)]);
}
