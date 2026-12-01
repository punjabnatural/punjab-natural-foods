import { query } from '../database/pool.js';
import { cached, invalidate } from '../redis/client.js';
import { HttpError } from '../utils/helpers.js';

const BANNERS_KEY = 'ph:banners';
const REVIEWS_KEY = 'ph:reviews';

export const invalidateBanners = () => invalidate(BANNERS_KEY);
export const invalidateReviews = () => invalidate(REVIEWS_KEY);

export function listPublicBanners() {
  return cached(BANNERS_KEY, 60, async () => {
    const { rows } = await query(
      `SELECT id, eyebrow, headline, subtext, button_text, button_link, image_url, sort_order
         FROM banners WHERE is_active ORDER BY sort_order, id`
    );
    return rows;
  });
}

export function listPublicReviews({ productSlug, limit = 50 } = {}) {
  const key = `${REVIEWS_KEY}:${productSlug || 'all'}:${limit}`;
  return cached(key, 60, async () => {
    const params = [];
    let where = `r.status = 'approved'`;
    if (productSlug) {
      params.push(productSlug);
      where += ` AND p.slug = $${params.length}`;
    }
    params.push(limit);
    const { rows } = await query(
      `SELECT r.id, r.name, r.product_bought, r.rating, r.body, r.created_at,
              p.slug AS product_slug
         FROM reviews r
         LEFT JOIN products p ON p.id = r.product_id
        WHERE ${where}
        ORDER BY r.created_at DESC, r.id DESC
        LIMIT $${params.length}`,
      params
    );
    return rows;
  });
}

export async function createPublicReview(input) {
  let productId = null;
  let productName = input.productBought || '';
  if (input.productSlug) {
    const { rows } = await query(
      'SELECT id, name FROM products WHERE slug = $1 AND is_active',
      [input.productSlug]
    );
    if (!rows[0]) throw new HttpError(404, 'Product not found');
    productId = rows[0].id;
    productName = rows[0].name;
  }
  const { rows } = await query(
    `INSERT INTO reviews(product_id, name, email, product_bought, rating, body)
     VALUES ($1,$2,$3,$4,$5,$6)
     RETURNING id, status, created_at`,
    [productId, input.name, input.email.toLowerCase(), productName, input.rating, input.body]
  );
  return rows[0];
}

export async function createContactMessage(input) {
  const { rows } = await query(
    `INSERT INTO contact_messages(name, email, message)
     VALUES ($1,$2,$3)
     RETURNING id, created_at`,
    [input.name, input.email.toLowerCase(), input.message]
  );
  return rows[0];
}
