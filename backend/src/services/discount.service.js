import { query } from '../database/pool.js';
import { HttpError, round2 } from '../utils/helpers.js';

/** Calculates the discount for a code row without mutating anything. */
export function computeDiscount(row, subtotal) {
  const now = new Date();
  if (!row || !row.is_active) throw new HttpError(400, 'This promo code is not valid');
  if (row.starts_at && new Date(row.starts_at) > now) throw new HttpError(400, 'This promo code is not active yet');
  if (row.expires_at && new Date(row.expires_at) < now) throw new HttpError(400, 'This promo code has expired');
  if (row.usage_limit !== null && row.times_used >= row.usage_limit) throw new HttpError(400, 'This promo code has reached its usage limit');
  if (subtotal < row.min_order) throw new HttpError(400, `Minimum order of ${row.min_order} required for this code`);
  const raw = row.type === 'percentage' ? (subtotal * row.value) / 100 : row.value;
  return round2(Math.min(raw, subtotal));
}

export async function validateCode(code, subtotal) {
  const { rows } = await query('SELECT * FROM discount_codes WHERE code = $1', [code.trim().toUpperCase()]);
  const amount = computeDiscount(rows[0], subtotal);
  return { code: rows[0].code, type: rows[0].type, value: rows[0].value, discountAmount: amount };
}

export async function listCodes() {
  const { rows } = await query('SELECT * FROM discount_codes ORDER BY created_at DESC');
  return rows;
}

const cols = (i) => ({
  code: i.code.trim().toUpperCase(), type: i.type, value: i.value, minOrder: i.minOrder ?? 0,
  startsAt: i.startsAt ?? null, expiresAt: i.expiresAt ?? null, usageLimit: i.usageLimit ?? null, isActive: i.isActive ?? true,
});

export async function createCode(input) {
  const d = cols(input);
  const { rows } = await query(
    `INSERT INTO discount_codes(code, type, value, min_order, starts_at, expires_at, usage_limit, is_active)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [d.code, d.type, d.value, d.minOrder, d.startsAt, d.expiresAt, d.usageLimit, d.isActive]
  );
  return rows[0];
}

export async function updateCode(id, input) {
  const d = cols(input);
  const { rows } = await query(
    `UPDATE discount_codes SET code=$2, type=$3, value=$4, min_order=$5, starts_at=$6, expires_at=$7,
            usage_limit=$8, is_active=$9 WHERE id=$1 RETURNING *`,
    [id, d.code, d.type, d.value, d.minOrder, d.startsAt, d.expiresAt, d.usageLimit, d.isActive]
  );
  if (!rows[0]) throw new HttpError(404, 'Promo code not found');
  return rows[0];
}

export async function setCodeActive(id, isActive) {
  const r = await query('UPDATE discount_codes SET is_active=$2 WHERE id=$1', [id, isActive]);
  if (!r.rowCount) throw new HttpError(404, 'Promo code not found');
}

export async function deleteCode(id) {
  const r = await query('DELETE FROM discount_codes WHERE id=$1', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Promo code not found');
}
