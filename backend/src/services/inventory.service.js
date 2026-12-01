import { query, withTransaction } from '../database/pool.js';
import { invalidateCatalog } from '../redis/client.js';
import { HttpError } from '../utils/helpers.js';

const BASE = `
  FROM product_variants v
  JOIN products p ON p.id = v.product_id
  JOIN inventory i ON i.variant_id = v.id`;

export async function listInventory({ filter, search, page, limit, offset }) {
  const where = [];
  const params = [];
  if (search) {
    params.push(`%${search.toLowerCase()}%`);
    where.push(`(lower(p.name) LIKE $${params.length} OR lower(v.sku) LIKE $${params.length})`);
  }
  if (filter === 'low') where.push('i.quantity > 0 AND i.quantity <= i.low_stock_threshold');
  if (filter === 'out') where.push('i.quantity = 0');
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = await query(`SELECT COUNT(*)::int AS n ${BASE} ${whereSql}`, params);
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT v.id AS variant_id, v.sku, v.label, p.id AS product_id, p.name AS product_name, p.is_active,
            i.quantity, i.low_stock_threshold, i.updated_at,
            CASE WHEN i.quantity = 0 THEN 'out_of_stock'
                 WHEN i.quantity <= i.low_stock_threshold THEN 'low_stock' ELSE 'in_stock' END AS status
       ${BASE} ${whereSql}
      ORDER BY (i.quantity = 0) DESC, (i.quantity <= i.low_stock_threshold) DESC, p.name, v.weight_grams
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { items: rows, pagination: { page, limit, total: total.rows[0].n, totalPages: Math.max(1, Math.ceil(total.rows[0].n / limit)) } };
}

/** mode: increase | decrease | set. Row-locked so concurrent adjustments cannot clash. */
export async function adjustStock(variantId, { mode, quantity, note, lowStockThreshold }, userId) {
  const result = await withTransaction(async (c) => {
    const cur = await c.query('SELECT quantity FROM inventory WHERE variant_id = $1 FOR UPDATE', [variantId]);
    if (!cur.rows[0]) throw new HttpError(404, 'Variant not found');
    const before = cur.rows[0].quantity;
    let after;
    let reason;
    if (mode === 'increase') { after = before + quantity; reason = 'restock'; }
    else if (mode === 'decrease') {
      after = before - quantity; reason = 'manual_adjustment';
      if (after < 0) throw new HttpError(400, `Cannot remove ${quantity}; only ${before} in stock`);
    } else { after = quantity; reason = 'set_quantity'; }

    await c.query(
      `UPDATE inventory SET quantity = $2, low_stock_threshold = COALESCE($3, low_stock_threshold), updated_at = now()
        WHERE variant_id = $1`,
      [variantId, after, lowStockThreshold ?? null]
    );
    if (after !== before) {
      await c.query(
        `INSERT INTO inventory_transactions(variant_id, change, quantity_after, reason, note, user_id)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [variantId, after - before, after, reason, note ?? null, userId]
      );
    }
    return { variantId, before, after };
  });
  await invalidateCatalog();
  return result;
}

export async function listHistory({ variantId, page, limit, offset }) {
  const params = [];
  let where = '';
  if (variantId) { params.push(variantId); where = `WHERE t.variant_id = $1`; }
  const total = await query(`SELECT COUNT(*)::int AS n FROM inventory_transactions t ${where}`, params);
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT t.id, t.change, t.quantity_after, t.reason, t.note, t.order_id, t.created_at,
            v.sku, v.label, p.name AS product_name, u.name AS user_name
       FROM inventory_transactions t
       JOIN product_variants v ON v.id = t.variant_id
       JOIN products p ON p.id = v.product_id
       LEFT JOIN users u ON u.id = t.user_id
       ${where} ORDER BY t.created_at DESC, t.id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { items: rows, pagination: { page, limit, total: total.rows[0].n, totalPages: Math.max(1, Math.ceil(total.rows[0].n / limit)) } };
}
