import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env.js';
import { prisma } from '../lib/prisma.js';

function fail(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return fail(res, 401, 'NO_TOKEN', 'Please log in');
  }

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return fail(res, 401, 'BAD_TOKEN', 'Invalid or expired token');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) return fail(res, 401, 'BAD_TOKEN', 'Invalid or expired token');

  req.user = user;
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user.role !== 'ADMIN') {
    return fail(res, 403, 'FORBIDDEN', 'Admins only');
  }
  next();
}