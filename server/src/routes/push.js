import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { pushKey } from '../services/notify.js';

const router = Router();

// Our server will send requests to this address, so only real push services are accepted
const PUSH_HOSTS = ['fcm.googleapis.com', '.push.services.mozilla.com', '.notify.windows.com', '.push.apple.com'];

export function isPushAddress(endpoint) {
  try {
    const { protocol, hostname } = new URL(endpoint);
    return protocol === 'https:'
      && PUSH_HOSTS.some((host) => (host.startsWith('.') ? hostname.endsWith(host) : hostname === host));
  } catch {
    return false;
  }
}

const text = (value) => typeof value === 'string' && value.length > 0 && value.length <= 1000;

router.get('/key', (req, res) => {
  res.json({ key: pushKey() });
});

router.post('/subscribe', requireAuth, async (req, res) => {
  const { endpoint, keys } = req.body ?? {};
  if (!text(endpoint) || !isPushAddress(endpoint) || !text(keys?.p256dh) || !text(keys?.auth)) {
    return res.status(400).json({ error: { code: 'BAD_SUBSCRIPTION', message: 'This browser sent an unknown push address' } });
  }
  const data = { userId: req.user.id, p256dh: keys.p256dh, auth: keys.auth };
  await prisma.pushSubscription.upsert({ where: { endpoint }, update: data, create: { endpoint, ...data } });
  res.status(201).json({ subscribed: true });
});

router.post('/unsubscribe', requireAuth, async (req, res) => {
  await prisma.pushSubscription.deleteMany({
    where: { userId: req.user.id, endpoint: String(req.body?.endpoint ?? '') },
  });
  res.json({ subscribed: false });
});

export default router;