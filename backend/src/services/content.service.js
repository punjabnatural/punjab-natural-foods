import { query, withTransaction } from '../database/pool.js';
import { cached, invalidate, invalidateCatalog } from '../redis/client.js';
import { HttpError } from '../utils/helpers.js';

const BANNERS_KEY = 'ph:banners';
const CAMPAIGNS_KEY = 'ph:campaigns';
const REVIEWS_KEY = 'ph:reviews';

export const invalidateBanners = () => invalidate(BANNERS_KEY);
export const invalidateCampaigns = () => invalidate(CAMPAIGNS_KEY);
export const invalidateReviews = () => invalidate(REVIEWS_KEY);

export function listPublicBanners() {
  return cached(BANNERS_KEY, 60, async () => {
    const { rows } = await query(
      `SELECT id, eyebrow, headline, subtext, button_text, button_link, image_url, sort_order
         FROM banners WHERE is_active AND placement = 'hero' ORDER BY sort_order, id`
    );
    return rows;
  });
}

export function listPublicCampaigns() {
  return cached(CAMPAIGNS_KEY, 60, async () => {
    const { rows } = await query(
      `SELECT id, eyebrow, headline, subtext, button_text, button_link, image_url, sort_order
         FROM banners WHERE is_active AND placement = 'campaign' ORDER BY sort_order, id`
    );
    return rows;
  });
}

export async function listAdminBanners() {
  const { rows } = await query(
    `SELECT id, placement, eyebrow, headline, subtext, button_text, button_link, image_url,
            sort_order, is_active, created_at, updated_at
       FROM banners ORDER BY placement, sort_order, id`
  );
  return rows;
}

export async function createBanner(input) {
  const { rows } = await query(
    `INSERT INTO banners(placement, eyebrow, headline, subtext, button_text, button_link, image_url, sort_order, is_active)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [input.placement, input.eyebrow ?? '', input.headline, input.subtext ?? '', input.buttonText, input.buttonLink, input.imageUrl, input.sortOrder ?? 0, input.isActive ?? true]
  );
  await invalidateBanners();
  await invalidateCampaigns();
  return rows[0];
}

export async function updateBanner(id, input) {
  const { rows } = await query(
    `UPDATE banners
        SET placement=$2, eyebrow=$3, headline=$4, subtext=$5, button_text=$6,
            button_link=$7, image_url=$8, sort_order=$9, is_active=$10, updated_at=now()
      WHERE id=$1 RETURNING *`,
    [id, input.placement, input.eyebrow ?? '', input.headline, input.subtext ?? '', input.buttonText, input.buttonLink, input.imageUrl, input.sortOrder ?? 0, input.isActive ?? true]
  );
  if (!rows[0]) throw new HttpError(404, 'Banner not found');
  await invalidateBanners();
  await invalidateCampaigns();
  return rows[0];
}

export async function setBannerActive(id, isActive) {
  const { rows } = await query(
    'UPDATE banners SET is_active=$2, updated_at=now() WHERE id=$1 RETURNING id',
    [id, isActive]
  );
  if (!rows[0]) throw new HttpError(404, 'Banner not found');
  await invalidateBanners();
  await invalidateCampaigns();
}

export async function reorderBanners(placement, ids) {
  await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT id FROM banners WHERE placement=$1 AND id=ANY($2::int[])',
      [placement, ids]
    );
    if (rows.length !== ids.length) throw new HttpError(400, 'Banner order contains an invalid item');
    for (const [index, id] of ids.entries()) {
      await client.query(
        'UPDATE banners SET sort_order=$2, updated_at=now() WHERE id=$1 AND placement=$3',
        [id, index, placement]
      );
    }
  });
  await invalidateBanners();
  await invalidateCampaigns();
  return { ok: true };
}

export async function deleteBanner(id) {
  const result = await query('DELETE FROM banners WHERE id=$1', [id]);
  if (!result.rowCount) throw new HttpError(404, 'Banner not found');
  await invalidateBanners();
  await invalidateCampaigns();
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

export async function listAdminReviews({ status, page, limit, offset }) {
  const filter = status || null;
  const total = await query(
    'SELECT COUNT(*)::int AS n FROM reviews WHERE ($1::text IS NULL OR status=$1)',
    [filter]
  );
  const { rows } = await query(
    `SELECT r.id, r.name, r.email, r.product_bought, r.rating, r.body, r.status, r.created_at,
            p.name AS product_name, p.slug AS product_slug
       FROM reviews r LEFT JOIN products p ON p.id = r.product_id
      WHERE ($1::text IS NULL OR r.status=$1)
      ORDER BY CASE r.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
               r.created_at DESC, r.id DESC
      LIMIT $2 OFFSET $3`,
    [filter, limit, offset]
  );
  return { items: rows, pagination: { page, limit, total: total.rows[0].n, totalPages: Math.max(1, Math.ceil(total.rows[0].n / limit)) } };
}

export async function updateReviewStatus(id, status) {
  const updated = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT product_id, rating, status FROM reviews WHERE id=$1 FOR UPDATE',
      [id]
    );
    const review = rows[0];
    if (!review) throw new HttpError(404, 'Review not found');
    if (review.status === status) return { id, status };

    if (review.product_id) {
      const { rows: products } = await client.query(
        'SELECT rating_average, rating_count FROM products WHERE id=$1 FOR UPDATE',
        [review.product_id]
      );
      if (products[0]) {
        let count = Number(products[0].rating_count);
        let total = Number(products[0].rating_average) * count;
        if (review.status === 'approved' && count > 0) { count -= 1; total -= Number(review.rating); }
        if (status === 'approved') { count += 1; total += Number(review.rating); }
        const average = count > 0 ? Math.round((total / count) * 10) / 10 : 0;
        await client.query(
          'UPDATE products SET rating_average=$2, rating_count=$3, updated_at=now() WHERE id=$1',
          [review.product_id, average, count]
        );
      }
    }

    await client.query('UPDATE reviews SET status=$2, updated_at=now() WHERE id=$1', [id, status]);
    return { id, status };
  });
  await invalidateReviews();
  await invalidateCatalog();
  return updated;
}

export async function deleteReview(id) {
  const deleted = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT product_id, rating, status FROM reviews WHERE id=$1 FOR UPDATE',
      [id]
    );
    const review = rows[0];
    if (!review) throw new HttpError(404, 'Review not found');

    if (review.product_id && review.status === 'approved') {
      const { rows: products } = await client.query(
        'SELECT rating_average, rating_count FROM products WHERE id=$1 FOR UPDATE',
        [review.product_id]
      );
      if (products[0]) {
        const count = Math.max(0, Number(products[0].rating_count) - 1);
        const total = Number(products[0].rating_average) * Number(products[0].rating_count) - Number(review.rating);
        const average = count > 0 ? Math.round((total / count) * 10) / 10 : 0;
        await client.query(
          'UPDATE products SET rating_average=$2, rating_count=$3, updated_at=now() WHERE id=$1',
          [review.product_id, average, count]
        );
      }
    }

    await client.query('DELETE FROM reviews WHERE id=$1', [id]);
    return review.status === 'approved' && Boolean(review.product_id);
  });
  await invalidateReviews();
  if (deleted) await invalidateCatalog();
}

export async function listContactMessages({ page, limit, offset }) {
  const total = await query('SELECT COUNT(*)::int AS n FROM contact_messages');
  const { rows } = await query(
    'SELECT id, name, email, message, created_at FROM contact_messages ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  return { items: rows, pagination: { page, limit, total: total.rows[0].n, totalPages: Math.max(1, Math.ceil(total.rows[0].n / limit)) } };
}

export async function listNewsletterSubscribers({ page, limit, offset }) {
  const total = await query('SELECT COUNT(*)::int AS n FROM newsletter_subscribers');
  const { rows } = await query(
    'SELECT id, email, created_at FROM newsletter_subscribers ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  return { items: rows, pagination: { page, limit, total: total.rows[0].n, totalPages: Math.max(1, Math.ceil(total.rows[0].n / limit)) } };
}
