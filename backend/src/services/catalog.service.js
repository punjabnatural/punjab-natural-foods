import { query, withTransaction } from '../database/pool.js';
import { cached, CACHE, invalidateCatalog } from '../redis/client.js';
import { config } from '../config.js';
import { HttpError, slugify } from '../utils/helpers.js';

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

export function listPublicCategories() {
  return cached(CACHE.categories, config.cacheTtl, async () => {
    const { rows } = await query(
      `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.sort_order,
              (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active)::int AS product_count
         FROM categories c WHERE c.is_active ORDER BY c.sort_order, c.id`
    );
    return rows;
  });
}

export async function listAdminCategories() {
  const { rows } = await query(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id)::int AS product_count
       FROM categories c ORDER BY c.id`
  );
  return rows;
}

export async function createCategory({ name, description, imageUrl, isActive }) {
  const { rows } = await query(
    'INSERT INTO categories(name, slug, description, image_url, is_active) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [name, slugify(name), description ?? null, imageUrl ?? null, isActive ?? true]
  );
  await invalidateCatalog();
  return rows[0];
}

export async function updateCategory(id, { name, description, imageUrl, isActive }) {
  const { rows } = await query(
    `UPDATE categories SET
        name = COALESCE($2, name),
        slug = COALESCE($3, slug),
        description = COALESCE($4, description),
        is_active = COALESCE($5, is_active),
        image_url = CASE WHEN $6 THEN $7 ELSE image_url END
      WHERE id = $1 RETURNING *`,
    [id, name ?? null, name ? slugify(name) : null, description ?? null, isActive ?? null, imageUrl !== undefined, imageUrl ?? null]
  );
  if (!rows[0]) throw new HttpError(404, 'Category not found');
  await invalidateCatalog();
  return rows[0];
}

export async function deleteCategory(id) {
  const used = await query('SELECT COUNT(*)::int AS n FROM products WHERE category_id = $1', [id]);
  if (used.rows[0].n > 0) throw new HttpError(409, 'Cannot delete a category that still has products. Move or delete its products first.');
  const r = await query('DELETE FROM categories WHERE id = $1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Category not found');
  await invalidateCatalog();
}

/* ------------------------------------------------------------------ */
/* Public catalog                                                      */
/* ------------------------------------------------------------------ */

const SORTS = {
  popularity: 'p.popularity DESC, p.id',
  price_asc: 'eff.effective ASC, p.id',
  price_desc: 'eff.effective DESC, p.id',
  newest: 'p.created_at DESC, p.id',
};

const LISTING_SELECT = `
  SELECT p.id, p.name, p.slug, p.short_description, p.images, p.popularity, p.created_at,
         p.is_featured, p.rating_average, p.rating_count, p.sale_ends_at,
         c.name AS category_name, c.slug AS category_slug,
         eff.price, eff.discount_price, eff.effective,
         stock.total_stock,
         (stock.total_stock > 0) AS in_stock
    FROM products p
    JOIN categories c ON c.id = p.category_id AND c.is_active
    JOIN LATERAL (
      SELECT v.price,
             CASE WHEN p.sale_ends_at <= now() THEN NULL ELSE v.discount_price END AS discount_price,
             COALESCE(CASE WHEN p.sale_ends_at <= now() THEN NULL ELSE v.discount_price END, v.price) AS effective
        FROM product_variants v WHERE v.product_id = p.id AND v.is_active
       ORDER BY COALESCE(CASE WHEN p.sale_ends_at <= now() THEN NULL ELSE v.discount_price END, v.price) ASC LIMIT 1
    ) eff ON TRUE
    JOIN LATERAL (
      SELECT COALESCE(SUM(i.quantity), 0)::int AS total_stock
        FROM product_variants v JOIN inventory i ON i.variant_id = v.id
       WHERE v.product_id = p.id AND v.is_active
    ) stock ON TRUE`;

export function listPublicProducts({ search, category, sort, page, limit, offset, inStock, featured }) {
  const sortKey = SORTS[sort] ? sort : 'popularity';
  const key = `${CACHE.catalog}${JSON.stringify({ search, category, sortKey, page, limit, inStock, featured })}`;
  return cached(key, config.cacheTtl, async () => {
    const where = ['p.is_active'];
    const params = [];
    if (search) {
      params.push(`%${search.toLowerCase()}%`);
      where.push(`(lower(p.name) LIKE $${params.length} OR lower(p.short_description) LIKE $${params.length})`);
    }
    if (category) {
      params.push(category);
      where.push(`c.slug = $${params.length}`);
    }
    if (featured) where.push('p.is_featured');
    if (inStock) where.push('stock.total_stock > 0');
    const whereSql = `WHERE ${where.join(' AND ')}`;

    const total = await query(
      `SELECT COUNT(*)::int AS n FROM (${LISTING_SELECT} ${whereSql}) t`, params
    );
    params.push(limit, offset);
    const { rows } = await query(
      `${LISTING_SELECT} ${whereSql} ORDER BY ${SORTS[sortKey]} LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    return {
      items: rows,
      pagination: { page, limit, total: total.rows[0].n, totalPages: Math.max(1, Math.ceil(total.rows[0].n / limit)) },
    };
  });
}

export function getHomeData() {
  return cached(CACHE.home, config.cacheTtl, async () => {
    let { rows: featured } = await query(
      `${LISTING_SELECT} WHERE p.is_active AND p.is_featured ORDER BY p.popularity DESC, p.id LIMIT 4`
    );
    if (!featured.length) {
      ({ rows: featured } = await query(
        `${LISTING_SELECT} WHERE p.is_active ORDER BY p.popularity DESC, p.id LIMIT 4`
      ));
    }
    return { featured };
  });
}

async function loadVariants(productId) {
  const { rows } = await query(
    `SELECT v.id, v.label, v.weight_grams, v.sku, v.price,
            CASE WHEN p.sale_ends_at <= now() THEN NULL ELSE v.discount_price END AS discount_price, v.is_active,
            COALESCE(i.quantity, 0)::int AS stock
       FROM product_variants v JOIN products p ON p.id = v.product_id
       LEFT JOIN inventory i ON i.variant_id = v.id
      WHERE v.product_id = $1 AND v.is_active ORDER BY v.weight_grams, v.id`,
    [productId]
  );
  return rows;
}

export function getPublicProduct(slug) {
  return cached(`${CACHE.product}${slug}`, config.cacheTtl, async () => {
    const { rows } = await query(
      `SELECT p.id, p.name, p.slug, p.short_description, p.description, p.images, p.specifications, p.popularity,
              p.is_featured, p.rating_average, p.rating_count, p.sale_ends_at,
              c.name AS category_name, c.slug AS category_slug, c.id AS category_id
         FROM products p JOIN categories c ON c.id = p.category_id AND c.is_active
        WHERE p.slug = $1 AND p.is_active`,
      [slug]
    );
    const product = rows[0];
    if (!product) return null;
    product.variants = await loadVariants(product.id);
    const related = await query(
      `${LISTING_SELECT} WHERE p.is_active AND p.category_id = $1 AND p.id <> $2
        ORDER BY p.popularity DESC LIMIT 4`,
      [product.category_id, product.id]
    );
    product.related = related.rows;
    return product;
  });
}

export async function getSlugs() {
  const { rows } = await query(
    `SELECT p.slug, p.updated_at FROM products p JOIN categories c ON c.id = p.category_id AND c.is_active WHERE p.is_active`
  );
  return rows;
}

/* ------------------------------------------------------------------ */
/* Admin product management                                            */
/* ------------------------------------------------------------------ */

export async function listAdminProducts({ search, category, status, page, limit, offset }) {
  const where = [];
  const params = [];
  if (search) {
    params.push(`%${search.toLowerCase()}%`);
    where.push(`lower(p.name) LIKE $${params.length}`);
  }
  if (category) { params.push(Number(category)); where.push(`p.category_id = $${params.length}`); }
  if (status === 'active') where.push('p.is_active');
  if (status === 'inactive') where.push('NOT p.is_active');
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const total = await query(`SELECT COUNT(*)::int AS n FROM products p ${whereSql}`, params);
  params.push(limit, offset);
  const { rows } = await query(
    `    SELECT p.id, p.name, p.slug, p.images, p.is_active, p.is_featured, p.sale_ends_at, p.category_id, c.name AS category_name,
            (SELECT COUNT(*) FROM product_variants v WHERE v.product_id = p.id)::int AS variant_count,
            (SELECT COALESCE(SUM(i.quantity),0) FROM product_variants v JOIN inventory i ON i.variant_id=v.id WHERE v.product_id = p.id)::int AS total_stock,
            (SELECT MIN(COALESCE(v.discount_price, v.price)) FROM product_variants v WHERE v.product_id = p.id) AS min_price
       FROM products p JOIN categories c ON c.id = p.category_id
       ${whereSql} ORDER BY p.created_at DESC, p.id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { items: rows, pagination: { page, limit, total: total.rows[0].n, totalPages: Math.max(1, Math.ceil(total.rows[0].n / limit)) } };
}

export async function getAdminProduct(id) {
  const { rows } = await query('SELECT * FROM products WHERE id = $1', [id]);
  if (!rows[0]) throw new HttpError(404, 'Product not found');
  const variants = await query(
    `SELECT v.id, v.label, v.weight_grams, v.sku, v.price, v.discount_price, v.is_active,
            COALESCE(i.quantity,0)::int AS stock, COALESCE(i.low_stock_threshold,10) AS low_stock_threshold
       FROM product_variants v LEFT JOIN inventory i ON i.variant_id = v.id
      WHERE v.product_id = $1 ORDER BY v.weight_grams, v.id`,
    [id]
  );
  return { ...rows[0], variants: variants.rows };
}

async function uniqueSlug(client, base, ignoreId = null) {
  let slug = slugify(base) || 'product';
  let n = 1;
  for (;;) {
    const { rows } = await client.query('SELECT id FROM products WHERE slug = $1 AND ($2::int IS NULL OR id <> $2)', [slug, ignoreId]);
    if (!rows.length) return slug;
    n += 1;
    slug = `${slugify(base)}-${n}`;
  }
}

async function upsertVariants(client, productId, variants, userId) {
  const keepIds = [];
  for (const v of variants) {
    if (v.id) {
      const r = await client.query(
        `UPDATE product_variants SET label=$3, weight_grams=$4, sku=$5, price=$6, discount_price=$7, is_active=$8
          WHERE id=$1 AND product_id=$2 RETURNING id`,
        [v.id, productId, v.label, v.weightGrams, v.sku, v.price, v.discountPrice ?? null, v.isActive ?? true]
      );
      if (!r.rows[0]) throw new HttpError(400, `Variant ${v.id} does not belong to this product`);
      keepIds.push(v.id);
    } else {
      const r = await client.query(
        `INSERT INTO product_variants(product_id, label, weight_grams, sku, price, discount_price, is_active)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [productId, v.label, v.weightGrams, v.sku, v.price, v.discountPrice ?? null, v.isActive ?? true]
      );
      const qty = v.quantity ?? 0;
      await client.query('INSERT INTO inventory(variant_id, quantity) VALUES ($1,$2)', [r.rows[0].id, qty]);
      await client.query(
        `INSERT INTO inventory_transactions(variant_id, change, quantity_after, reason, note, user_id)
         VALUES ($1,$2,$2,'initial','Variant created',$3)`,
        [r.rows[0].id, qty, userId]
      );
      keepIds.push(r.rows[0].id);
    }
  }
  // Variants removed from the form are deleted (order history keeps its own snapshot of names/prices).
  await client.query('DELETE FROM product_variants WHERE product_id = $1 AND NOT (id = ANY($2::int[]))', [productId, keepIds]);
}

export async function createProduct(input, userId) {
  const id = await withTransaction(async (c) => {
    const slug = await uniqueSlug(c, input.slug || input.name);
    const r = await c.query(
      `INSERT INTO products(category_id, name, weight_kg, slug, short_description, description, images, specifications, is_active, is_featured, sale_ends_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [input.categoryId, input.name, input.weightKg ?? 0.5, slug, input.shortDescription ?? '', input.description ?? '',
       JSON.stringify(input.images ?? []), JSON.stringify(input.specifications ?? {}), input.isActive ?? true,
       input.isFeatured ?? false, input.saleEndsAt ?? null]
    );
    await upsertVariants(c, r.rows[0].id, input.variants, userId);
    return r.rows[0].id;
  });
  await invalidateCatalog();
  return getAdminProduct(id);
}

export async function updateProduct(id, input, userId) {
  await withTransaction(async (c) => {
    const existing = await c.query('SELECT id, name, slug, weight_kg, is_featured, sale_ends_at FROM products WHERE id = $1 FOR UPDATE', [id]);
    if (!existing.rows[0]) throw new HttpError(404, 'Product not found');
    // Keep the URL stable unless the name changed.
    const slug = input.slug
      ? await uniqueSlug(c, input.slug, id)
      : input.name !== existing.rows[0].name
        ? await uniqueSlug(c, input.name, id)
        : existing.rows[0].slug;
    await c.query(
      `UPDATE products SET category_id=$2, name=$3, slug=$4, short_description=$5, description=$6,
              images=$7, specifications=$8, is_active=$9, is_featured=$10, sale_ends_at=$11, weight_kg=$12, updated_at=now() WHERE id=$1`,
      [id, input.categoryId, input.name, slug, input.shortDescription ?? '', input.description ?? '',
       JSON.stringify(input.images ?? []), JSON.stringify(input.specifications ?? {}), input.isActive ?? true,
       input.isFeatured ?? existing.rows[0].is_featured,
       input.saleEndsAt === undefined ? existing.rows[0].sale_ends_at : input.saleEndsAt,
       input.weightKg ?? existing.rows[0].weight_kg]
    );
    await upsertVariants(c, id, input.variants, userId);
  });
  await invalidateCatalog();
  return getAdminProduct(id);
}

export async function setProductActive(id, isActive) {
  const r = await query('UPDATE products SET is_active=$2, updated_at=now() WHERE id=$1 RETURNING id', [id, isActive]);
  if (!r.rowCount) throw new HttpError(404, 'Product not found');
  await invalidateCatalog();
}

export async function deleteProduct(id) {
  const r = await query('DELETE FROM products WHERE id = $1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Product not found');
  await invalidateCatalog();
}
