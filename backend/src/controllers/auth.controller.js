import { parse } from '../utils/validate.js';
import { loginSchema, changePasswordSchema } from '../utils/schemas.js';
import { verifyCredentials, changePassword } from '../services/auth.service.js';

export async function login(request, reply) {
  const { email, password } = parse(loginSchema, request.body);
  const user = await verifyCredentials(email, password);
  const token = await reply.jwtSign({ sub: user.id, role: user.role });
  return { token, user };
}

export const me = async (request) => {
  const { id, name, email, role } = request.authUser;
  return { id, name, email, role };
};

export async function updatePassword(request) {
  const { currentPassword, newPassword } = parse(changePasswordSchema, request.body);
  await changePassword(request.authUser.id, currentPassword, newPassword);
  return { ok: true };
}
