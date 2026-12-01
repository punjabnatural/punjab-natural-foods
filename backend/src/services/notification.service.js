import { query } from '../database/pool.js';
import { HttpError } from '../utils/helpers.js';

export async function listOrderNotifications(userId) {
  const [notifications, unread] = await Promise.all([
    query(
      `SELECT n.id, n.order_id, n.created_at, n.read_at,
              o.order_number, o.customer_name, o.total AS order_total
         FROM order_notifications n
         JOIN orders o ON o.id = n.order_id
        WHERE n.user_id = $1
        ORDER BY n.created_at DESC, n.id DESC
        LIMIT 20`,
      [userId]
    ),
    query('SELECT COUNT(*)::int AS count FROM order_notifications WHERE user_id = $1 AND read_at IS NULL', [userId]),
  ]);
  return { notifications: notifications.rows, unread_count: unread.rows[0].count };
}

export async function markOrderNotificationRead(id, userId) {
  const { rowCount } = await query(
    'UPDATE order_notifications SET read_at = COALESCE(read_at, now()) WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  if (!rowCount) throw new HttpError(404, 'Notification not found');
  return { ok: true };
}

export async function markAllOrderNotificationsRead(userId) {
  await query(
    'UPDATE order_notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL',
    [userId]
  );
  return { ok: true };
}
