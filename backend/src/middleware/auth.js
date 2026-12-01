import { query } from '../database/pool.js';
import { HttpError } from '../utils/helpers.js';

/** Verifies the Bearer JWT and confirms the user is still active. */
export async function authenticate(request) {
  try {
    await request.jwtVerify();
  } catch {
    throw new HttpError(401, 'Authentication required');
  }
  const { rows } = await query('SELECT id, name, email, role, is_active FROM users WHERE id = $1', [request.user.sub]);
  const user = rows[0];
  if (!user || !user.is_active) throw new HttpError(401, 'Account is disabled or no longer exists');
  request.authUser = user;
}

/** Role-based authorization. Use after `authenticate`. */
export const requireRole = (...roles) => async (request) => {
  if (!request.authUser || !roles.includes(request.authUser.role)) {
    throw new HttpError(403, 'You do not have permission to perform this action');
  }
};
