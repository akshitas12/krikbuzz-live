import bcrypt from 'bcrypt';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env.js';
import { prisma } from '../lib/prisma.js';

const router = Router();
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12);

const WINDOW_MS = 15 * 60 * 1000;
// Only failed attempts count here, which slows password guessing without blocking real fans
router.use(rateLimit({ windowMs: WINDOW_MS, limit: 100, skipSuccessfulRequests: true }));
const signupLimit = rateLimit({ windowMs: WINDOW_MS, limit: 200 });

function session(user) {
  const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: '1d' });
  const { id, email, name, role } = user;
  return { token, user: { id, email, name, role } };
}

function fail(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function readText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

router.post('/signup', signupLimit, async (req, res) => {
  const email = readText(req.body?.email).toLowerCase();
  const name = readText(req.body?.name);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return fail(res, 400, 'BAD_EMAIL', 'Enter a valid email');
  }
  if (!name || name.length > 40) {
    return fail(res, 400, 'BAD_NAME', 'Name must be 1 to 40 characters');
  }
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return fail(res, 400, 'BAD_PASSWORD', 'Password must be 8 to 72 characters');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    // role is never read from the request
    const user = await prisma.user.create({ data: { email, name, passwordHash } });
    res.status(201).json(session(user));
  } catch (error) {
    if (error.code === 'P2002') {
      return fail(res, 409, 'EMAIL_TAKEN', 'Email is already registered');
    }
    throw error;
  }
});

router.post('/login', async (req, res) => {
  const email = readText(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !matches) {
    return fail(res, 401, 'BAD_CREDENTIALS', 'Wrong email or password');
  }
  res.json(session(user));
});

export default router;