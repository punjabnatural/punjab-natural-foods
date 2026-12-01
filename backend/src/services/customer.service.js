import { query } from '../database/pool.js';
import { HttpError } from '../utils/helpers.js';

export async function listCustomers({ search, page, limit, offset }) {
  const params = [];
  let where = '';
  if (search) {
    params.push(`%${search.toLowerCase()}%`);
    where = `WHERE lower(c.full_name) LIKE $1 OR c.phone LIKE $1 OR lower(COALESCE(c.email,'')) LIKE $1`;
  }
  const total = await query(`SELECT COUNT(*)::int AS n FROM customers c ${where}`, params);
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT c.*, COUNT(o.id)::int AS order_count,
            COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'cancelled'),0) AS total_spent,
            MAX(o.created_at) AS last_order_at
       FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
       ${where} GROUP BY c.id ORDER BY MAX(o.created_at) DESC NULLS LAST, c.id DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return { items: rows, pagination: { page, limit, total: total.rows[0].n, totalPages: Math.max(1, Math.ceil(total.rows[0].n / limit)) } };
}

export async function getCustomer(id) {
  const { rows } = await query('SELECT * FROM customers WHERE id = $1', [id]);
  if (!rows[0]) throw new HttpError(404, 'Customer not found');
  const orders = await query(
    'SELECT id, order_number, status, total, created_at FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 50', [id]
  );
  return { ...rows[0], orders: orders.rows };
}

export async function subscribe(email) {
  await query('INSERT INTO newsletter_subscribers(email) VALUES ($1) ON CONFLICT (email) DO NOTHING', [email.toLowerCase()]);
}
