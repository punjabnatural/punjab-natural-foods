import bcrypt from 'bcryptjs';
import { query } from '../database/pool.js';
import { HttpError } from '../utils/helpers.js';

// Pre-computed hash so login takes similar time whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

export async function verifyCredentials(email, password) {
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
  const user = rows[0];
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok || !user.is_active) throw new HttpError(401, 'Invalid email or password');
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function changePassword(userId, current, next) {
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  if (!rows[0] || !(await bcrypt.compare(current, rows[0].password_hash))) {
    throw new HttpError(400, 'Current password is incorrect');
  }
  await query('UPDATE users SET password_hash = $2 WHERE id = $1', [userId, await bcrypt.hash(next, 12)]);
}
