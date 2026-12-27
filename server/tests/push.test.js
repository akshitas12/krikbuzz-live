import request from 'supertest';
import webpush from 'web-push';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { notifyWicket } from '../src/services/notify.js';

const email = `push-${Date.now()}@example.com`;
const endpoint = `https://fcm.googleapis.com/fcm/send/test-${Date.now()}`;
const keys = { p256dh: 'test-key', auth: 'test-auth' };
let token;

const subscribe = (body) =>
  request(app).post('/api/push/subscribe').set('Authorization', `Bearer ${token}`).send(body);

beforeAll(async () => {
  const pair = webpush.generateVAPIDKeys();
  process.env.VAPID_PUBLIC_KEY = pair.publicKey;
  process.env.VAPID_PRIVATE_KEY = pair.privateKey;
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email, password: 'CorrectHorse123', name: 'Alerts' });
  token = res.body.token;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

describe('wicket alerts', () => {
  it('refuses addresses that are not push services', async () => {
    expect((await subscribe({ endpoint: 'https://example.com/x', keys })).status).toBe(400);
    expect((await subscribe({ endpoint: 'http://localhost:4000', keys })).status).toBe(400);
  });

  it('sends to subscribers and forgets dropped ones', async () => {
    expect((await subscribe({ endpoint, keys })).status).toBe(201);
    // Nothing real is sent: the push service is faked and says "gone"
    const send = vi.spyOn(webpush, 'sendNotification').mockImplementation(async (subscription) => {
      if (subscription.endpoint === endpoint) throw Object.assign(new Error('gone'), { statusCode: 410 });
    });
    await notifyWicket({ dismissedName: 'R. Marlin', inningsNo: 1, totalRuns: 20, totalWickets: 1 });
    expect(send).toHaveBeenCalled();
    expect(await prisma.pushSubscription.findUnique({ where: { endpoint } })).toBeNull();
    send.mockRestore();
  });
});