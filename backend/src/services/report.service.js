import { query } from '../database/pool.js';

// Revenue counts every order that is not cancelled.
const LIVE = "o.status <> 'cancelled'";

export async function dashboardStats() {
  const [orders, products, low, recent, daily, statusMix] = await Promise.all([
    query(`SELECT COUNT(*)::int AS total,
                  COALESCE(SUM(total) FILTER (WHERE status <> 'cancelled'),0) AS revenue,
                  COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
                  COUNT(*) FILTER (WHERE status = 'delivered')::int AS completed,
                  COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled
             FROM orders`),
    query('SELECT COUNT(*)::int AS n FROM products'),
    query(`SELECT COUNT(*)::int AS n FROM (
             SELECT p.id FROM products p JOIN product_variants v ON v.product_id = p.id
               JOIN inventory i ON i.variant_id = v.id
              GROUP BY p.id HAVING MIN(i.quantity - i.low_stock_threshold) <= 0) t`),
    query(`SELECT id, order_number, customer_name, total, status, created_at FROM orders ORDER BY created_at DESC LIMIT 6`),
    query(`SELECT to_char(d::date,'YYYY-MM-DD') AS day,
                  COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'cancelled'),0) AS revenue,
                  COUNT(o.id)::int AS orders
             FROM generate_series(current_date - 13, current_date, '1 day') d
             LEFT JOIN orders o ON o.created_at::date = d::date
            GROUP BY d ORDER BY d`),
    query('SELECT status, COUNT(*)::int AS count FROM orders GROUP BY status'),
  ]);
  const o = orders.rows[0];
  return {
    totalOrders: o.total, totalRevenue: o.revenue, pendingOrders: o.pending, completedOrders: o.completed,
    cancelledOrders: o.cancelled, totalProducts: products.rows[0].n, lowStockProducts: low.rows[0].n,
    recentOrders: recent.rows, dailySales: daily.rows, statusBreakdown: statusMix.rows,
  };
}

export async function salesReport({ period, from, to }) {
  const trunc = period === 'monthly' ? 'month' : 'day';
  const fmt = period === 'monthly' ? 'YYYY-MM' : 'YYYY-MM-DD';
  const params = [];
  const where = [LIVE];
  if (from) { params.push(from); where.push(`o.created_at >= $${params.length}::date`); }
  if (to) { params.push(to); where.push(`o.created_at < ($${params.length}::date + 1)`); }
  const { rows } = await query(
    `SELECT to_char(date_trunc('${trunc}', o.created_at), '${fmt}') AS period,
            COUNT(*)::int AS orders, COALESCE(SUM(o.total),0) AS revenue,
            COALESCE(SUM(o.discount_amount),0) AS discounts
       FROM orders o WHERE ${where.join(' AND ')} GROUP BY 1 ORDER BY 1 DESC LIMIT 366`,
    params
  );
  const totals = rows.reduce((a, r) => ({ orders: a.orders + r.orders, revenue: a.revenue + r.revenue, discounts: a.discounts + r.discounts }), { orders: 0, revenue: 0, discounts: 0 });
  return { period: period === 'monthly' ? 'monthly' : 'daily', rows, totals };
}

export async function bestSellers({ from, to, limit = 10 }) {
  const params = [];
  const where = [LIVE];
  if (from) { params.push(from); where.push(`o.created_at >= $${params.length}::date`); }
  if (to) { params.push(to); where.push(`o.created_at < ($${params.length}::date + 1)`); }
  params.push(limit);
  const { rows } = await query(
    `SELECT oi.product_name, SUM(oi.quantity)::int AS units, COALESCE(SUM(oi.line_total),0) AS revenue
       FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE ${where.join(' AND ')} GROUP BY oi.product_name ORDER BY units DESC, revenue DESC LIMIT $${params.length}`,
    params
  );
  return rows;
}

export async function inventoryReport() {
  const { rows } = await query(
    `SELECT p.name AS product_name, v.label, v.sku, i.quantity, i.low_stock_threshold,
            COALESCE(v.discount_price, v.price) AS unit_price,
            (i.quantity * COALESCE(v.discount_price, v.price)) AS stock_value,
            CASE WHEN i.quantity = 0 THEN 'out_of_stock'
                 WHEN i.quantity <= i.low_stock_threshold THEN 'low_stock' ELSE 'in_stock' END AS status
       FROM product_variants v JOIN products p ON p.id = v.product_id JOIN inventory i ON i.variant_id = v.id
      ORDER BY i.quantity ASC, p.name`
  );
  const summary = {
    totalUnits: rows.reduce((s, r) => s + r.quantity, 0),
    stockValue: rows.reduce((s, r) => s + r.stock_value, 0),
    lowStock: rows.filter((r) => r.status === 'low_stock').length,
    outOfStock: rows.filter((r) => r.status === 'out_of_stock').length,
  };
  return { summary, rows };
}
