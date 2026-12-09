import { createHash } from 'node:crypto';
import { query, withTransaction } from '../database/pool.js';
import { invalidateCatalog } from '../redis/client.js';
import { HttpError, normalizePhone, round2 } from '../utils/helpers.js';
import { computeDiscount } from './discount.service.js';
import { getPublicSettings } from './settings.service.js';

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

// Allowed forward transitions. Cancelled and delivered are terminal.
const TRANSITIONS = {
  pending: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

/**
 * Places an order inside one PostgreSQL transaction:
 *  - locks each variant's inventory row (FOR UPDATE, in id order to avoid deadlocks)
 *  - re-reads prices from the DB (never trusts client prices)
 *  - decrements stock only if enough is available
 *  - consumes the promo code atomically
 */
export async function placeOrder(input, idempotencyKey) {
  const settings = await getPublicSettings();
  const phone = normalizePhone(input.phone);
  const idempotencyKeyHash = idempotencyKey
    ? createHash('sha256').update(`${phone}\0${idempotencyKey}`).digest('hex')
    : null;

  let orderId;
  let created = true;
  try {
    orderId = await withTransaction(async (c) => {
      if (idempotencyKeyHash) {
        await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [idempotencyKeyHash]);
        const existing = await c.query('SELECT id FROM orders WHERE idempotency_key_hash = $1', [idempotencyKeyHash]);
        if (existing.rows[0]) {
          created = false;
          return existing.rows[0].id;
        }
      }

      // Merge duplicate variant lines and lock in a stable order.
      const merged = new Map();
      for (const it of input.items) merged.set(it.variantId, (merged.get(it.variantId) || 0) + it.quantity);
      const ids = [...merged.keys()].sort((a, b) => a - b);

      const lines = [];
      for (const variantId of ids) {
        const qty = merged.get(variantId);
        const { rows } = await c.query(
          `SELECT v.id, v.label, v.price, v.discount_price, v.is_active AS v_active,
                  p.id AS product_id, p.name, p.is_active AS p_active, i.quantity
             FROM product_variants v
             JOIN products p ON p.id = v.product_id
             JOIN inventory i ON i.variant_id = v.id
            WHERE v.id = $1 FOR UPDATE OF i`,
          [variantId]
        );
        const r = rows[0];
        if (!r || !r.v_active || !r.p_active) throw new HttpError(409, 'One of the items in your cart is no longer available');
        if (r.quantity < qty) {
          throw new HttpError(409, r.quantity === 0
            ? `${r.name} (${r.label}) is out of stock`
            : `Only ${r.quantity} of ${r.name} (${r.label}) left in stock`);
        }
        const unit = r.discount_price ?? r.price;
        lines.push({ ...r, qty, unit, lineTotal: round2(unit * qty) });
      }

      const subtotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));

      let discountAmount = 0;
      let discountCode = null;
      if (input.discountCode) {
        const { rows } = await c.query('SELECT * FROM discount_codes WHERE code = $1 FOR UPDATE', [input.discountCode.trim().toUpperCase()]);
        discountAmount = computeDiscount(rows[0], subtotal);
        discountCode = rows[0].code;
        await c.query('UPDATE discount_codes SET times_used = times_used + 1 WHERE id = $1', [rows[0].id]);
      }

      const afterDiscount = subtotal - discountAmount;
      const shippingFee = afterDiscount >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
      const total = round2(afterDiscount + shippingFee);

      // Customer record keyed by phone number.
      const cust = await c.query(
        `INSERT INTO customers(full_name, phone, email, address, city) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (phone) DO UPDATE SET full_name = EXCLUDED.full_name,
           email = COALESCE(EXCLUDED.email, customers.email), address = EXCLUDED.address, city = EXCLUDED.city
         RETURNING id`,
        [input.fullName, phone, input.email || null, input.address, input.city]
      );

      const nextOrderId = await c.query("SELECT nextval(pg_get_serial_sequence('orders', 'id')) AS id");
      const newOrderId = nextOrderId.rows[0].id;
      const orderNumber = `O-${String(newOrderId).padStart(3, '0')}`;

      await c.query(
        `INSERT INTO orders(id, order_number, customer_id, customer_name, phone, email, address, city, instructions,
                            subtotal, discount_code, discount_amount, shipping_fee, total, idempotency_key_hash)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id, order_number, created_at`,
        [newOrderId, orderNumber, cust.rows[0].id, input.fullName, phone, input.email || null, input.address, input.city,
          input.instructions || null, subtotal, discountCode, discountAmount, shippingFee, total, idempotencyKeyHash]
      );

      for (const l of lines) {
        await c.query(
          `INSERT INTO order_items(order_id, product_id, variant_id, product_name, variant_label, unit_price, quantity, line_total)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [newOrderId, l.product_id, l.id, l.name, l.label, l.unit, l.qty, l.lineTotal]
        );
        const upd = await c.query(
          'UPDATE inventory SET quantity = quantity - $2, updated_at = now() WHERE variant_id = $1 AND quantity >= $2 RETURNING quantity',
          [l.id, l.qty]
        );
        if (!upd.rows[0]) throw new HttpError(409, `${l.name} (${l.label}) just went out of stock`);
        await c.query(
          `INSERT INTO inventory_transactions(variant_id, change, quantity_after, reason, note, order_id)
           VALUES ($1,$2,$3,'order',$4,$5)`,
          [l.id, -l.qty, upd.rows[0].quantity, `Order ${orderNumber}`, newOrderId]
        );
        await c.query('UPDATE products SET popularity = popularity + $2 WHERE id = $1', [l.product_id, l.qty]);
      }
      await c.query(
        `INSERT INTO order_notifications(user_id, order_id)
         SELECT id, $1 FROM users WHERE role = 'admin' AND is_active
         ON CONFLICT (user_id, order_id) DO NOTHING`,
        [newOrderId]
      );
      return newOrderId;
    });
  } catch (error) {
    if (!idempotencyKeyHash || error.code !== '23505' || error.constraint !== 'idx_orders_idempotency_key_hash_unique') {
      throw error;
    }
    const existing = await query('SELECT id FROM orders WHERE idempotency_key_hash = $1', [idempotencyKeyHash]);
    if (!existing.rows[0]) throw error;
    return getOrderById(existing.rows[0].id);
  }

  if (created) await invalidateCatalog(); // stock changed
  return getOrderById(orderId);
}

async function itemsFor(orderIds) {
  if (!orderIds.length) return {};
  const { rows } = await query(
    `SELECT oi.order_id, oi.product_name, oi.variant_label, oi.unit_price, oi.quantity, oi.line_total,
            COALESCE(p.weight_kg, 0.5) AS weight_kg
       FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = ANY($1::int[]) ORDER BY oi.id`,
    [orderIds]
  );
  const map = {};
  for (const r of rows) (map[r.order_id] ||= []).push(r);
  return map;
}

export async function getOrderById(id) {
  const { rows } = await query('SELECT * FROM orders WHERE id = $1', [id]);
  if (!rows[0]) throw new HttpError(404, 'Order not found');
  const items = await itemsFor([id]);
  return { ...rows[0], items: items[id] || [] };
}

export async function updateOrderTrackingNumber(id, trackingNumber) {
  const { rowCount } = await query(
    'UPDATE orders SET tracking_number = $2, updated_at = now() WHERE id = $1',
    [id, trackingNumber]
  );
  if (!rowCount) throw new HttpError(404, 'Order not found');
  return getOrderById(id);
}

export async function getOrderReceipt(orderNumber, phone) {
  const { rows } = await query(
    'SELECT * FROM orders WHERE upper(order_number) = upper($1)',
    [orderNumber]
  );
  const order = rows[0];
  if (!order || !phone || normalizePhone(order.phone) !== normalizePhone(phone)) {
    throw new HttpError(404, 'Receipt not found');
  }
  const items = await itemsFor([order.id]);
  const settings = await getPublicSettings();
  return {
    order: {
      order_number: order.order_number, status: order.status, created_at: order.created_at,
      customer_name: order.customer_name, phone: order.phone, email: order.email,
      address: order.address, city: order.city, instructions: order.instructions,
      payment_method: order.payment_method, subtotal: order.subtotal,
      discount_code: order.discount_code, discount_amount: order.discount_amount,
      shipping_fee: order.shipping_fee, total: order.total, items: items[order.id] || [],
    },
    company: {
      companyName: settings.companyName, companyWebsite: settings.companyWebsite,
      companyPhone: settings.companyPhone, companyEmail: settings.companyEmail,
      companyAddress: settings.companyAddress, whatsappNumber: settings.whatsappNumber,
    },
  };
}

/** Public tracking: both order number and phone must match. Returns a limited view. */
export async function trackOrder(orderNumber, phone) {
  const { rows } = await query(
    'SELECT * FROM orders WHERE upper(order_number) = upper($1) AND phone = $2',
    [orderNumber.trim(), normalizePhone(phone)]
  );
  // Same message for "no such order" and "wrong phone" so order numbers cannot be probed.
  if (!rows[0]) throw new HttpError(404, 'No order found with those details');
  const o = rows[0];
  const items = await itemsFor([o.id]);
  return {
    orderNumber: o.order_number, status: o.status, createdAt: o.created_at, updatedAt: o.updated_at,
    customerName: o.customer_name, city: o.city, address: o.address, paymentMethod: o.payment_method,
    subtotal: o.subtotal, discountCode: o.discount_code, discountAmount: o.discount_amount,
    shippingFee: o.shipping_fee, total: o.total, items: items[o.id] || [],
  };
}

export async function listOrders({ status, search, from, to, page, limit, offset }) {
  const where = [];
  const params = [];
  if (status) { params.push(status); where.push(`o.status = $${params.length}`); }
  if (search) {
    params.push(`%${search.toLowerCase()}%`);
    where.push(`(lower(o.order_number) LIKE $${params.length} OR lower(o.customer_name) LIKE $${params.length} OR o.phone LIKE $${params.length})`);
  }
  if (from) { params.push(from); where.push(`o.created_at >= $${params.length}::date`); }
  if (to) { params.push(to); where.push(`o.created_at < ($${params.length}::date + 1)`); }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = await query(`SELECT COUNT(*)::int AS n FROM orders o ${whereSql}`, params);
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT o.* FROM orders o ${whereSql} ORDER BY o.created_at DESC, o.id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  const items = await itemsFor(rows.map((r) => r.id));
  return {
    items: rows.map((r) => ({ ...r, items: items[r.id] || [] })),
    pagination: { page, limit, total: total.rows[0].n, totalPages: Math.max(1, Math.ceil(total.rows[0].n / limit)) },
  };
}

/** Status change. Cancelling returns reserved stock to inventory. */
export async function updateOrderStatus(id, nextStatus, userId) {
  await withTransaction(async (c) => {
    const { rows } = await c.query('SELECT id, order_number, status FROM orders WHERE id = $1 FOR UPDATE', [id]);
    const o = rows[0];
    if (!o) throw new HttpError(404, 'Order not found');
    if (o.status === nextStatus) return;
    if (!TRANSITIONS[o.status].includes(nextStatus)) {
      throw new HttpError(400, `An order that is ${o.status} cannot be changed to ${nextStatus}`);
    }
    if (nextStatus === 'cancelled') {
      const items = await c.query('SELECT variant_id, quantity FROM order_items WHERE order_id = $1 AND variant_id IS NOT NULL ORDER BY variant_id', [id]);
      for (const it of items.rows) {
        const upd = await c.query(
          'UPDATE inventory SET quantity = quantity + $2, updated_at = now() WHERE variant_id = $1 RETURNING quantity',
          [it.variant_id, it.quantity]
        );
        if (upd.rows[0]) {
          await c.query(
            `INSERT INTO inventory_transactions(variant_id, change, quantity_after, reason, note, order_id, user_id)
             VALUES ($1,$2,$3,'order_cancelled',$4,$5,$6)`,
            [it.variant_id, it.quantity, upd.rows[0].quantity, `Order ${o.order_number} cancelled`, id, userId]
          );
        }
      }
    }
    await c.query('UPDATE orders SET status = $2, updated_at = now() WHERE id = $1', [id, nextStatus]);
  });
  await invalidateCatalog();
  return getOrderById(id);
}
