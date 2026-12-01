import { query } from '../database/pool.js';
import { cached, invalidate } from '../redis/client.js';

const KEY = 'ph:settings';

export function getSettings() {
  return cached(KEY, 300, async () => {
    const { rows } = await query('SELECT key, value FROM settings');
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  });
}

export async function getPublicSettings() {
  const s = await getSettings();
  return {
    storeName: s.store_name, currency: s.currency,
    shippingFee: Number(s.shipping_fee), freeShippingThreshold: Number(s.free_shipping_threshold),
    contactPhone: s.contact_phone, contactEmail: s.contact_email,
  };
}

export async function updateSettings(values) {
  const map = {
    storeName: 'store_name', currency: 'currency', shippingFee: 'shipping_fee',
    freeShippingThreshold: 'free_shipping_threshold', contactPhone: 'contact_phone', contactEmail: 'contact_email',
  };
  for (const [k, col] of Object.entries(map)) {
    if (values[k] === undefined) continue;
    await query(
      `INSERT INTO settings(key, value) VALUES ($1,$2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [col, String(values[k])]
    );
  }
  await invalidate(KEY);
  return getPublicSettings();
}
