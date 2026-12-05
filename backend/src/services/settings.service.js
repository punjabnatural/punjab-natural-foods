import { query } from '../database/pool.js';
import { cached, invalidate } from '../redis/client.js';

const KEY = 'ph:settings';

export function getSettings() {
  return cached(KEY, 60, async () => {
    const { rows } = await query('SELECT key, value FROM settings');
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  });
}

export async function getPublicSettings() {
  const s = await getSettings();
  return {
    storeName: s.store_name || 'Punjab Natural Foods', currency: s.currency || 'PKR',
    companyName: s.store_name || '',
    shippingFee: Number(s.shipping_fee || 0), freeShippingThreshold: Number(s.free_shipping_threshold || 0),
    contactPhone: s.contact_phone || '', contactEmail: s.contact_email || 'hello@punjabnaturalfoods.com',
    announcementText: s.announcement_text || 'FREE DELIVERY ALL OVER PAKISTAN | CASH ON DELIVERY AVAILABLE',
    whatsappNumber: s.whatsapp_number || '', aboutText: s.about_text || '',
    companyPhone: s.company_phone || '', companyEmail: s.company_email || '',
    companyAddress: s.company_address || '', companyCity: s.company_city || '',
    companyWebsite: s.company_website || '',
    storeVisitors: Number(s.store_visitors || 0), peopleReached: Number(s.people_reached || 0),
    happyCustomers: Number(s.happy_customers || 0), fiveStarRating: Number(s.five_star_rating || 0),
    stats: {
      visitors: Number(s.store_visitors || 0),
      peopleReached: Number(s.people_reached || 0),
      happyCustomers: Number(s.happy_customers || 0),
      fiveStarRating: Number(s.five_star_rating || 0),
    },
  };
}

export async function updateSettings(values) {
  const map = {
    storeName: 'store_name', currency: 'currency', shippingFee: 'shipping_fee',
    freeShippingThreshold: 'free_shipping_threshold', contactPhone: 'contact_phone', contactEmail: 'contact_email',
    announcementText: 'announcement_text', storeVisitors: 'store_visitors',
    peopleReached: 'people_reached', happyCustomers: 'happy_customers',
    fiveStarRating: 'five_star_rating', whatsappNumber: 'whatsapp_number', aboutText: 'about_text',
    companyPhone: 'company_phone', companyEmail: 'company_email',
    companyAddress: 'company_address', companyCity: 'company_city',
    companyWebsite: 'company_website',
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
