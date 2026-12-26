// Checks the API exactly as the event brief describes it
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { ensureMatch, playNextBall } from '../src/simulator/store.js';

const id = `contract-${Date.now()}`;
const fanEmail = `${id}-fan@example.com`;
const adminEmail = `${id}-admin@example.com`;
const password = 'CorrectHorse123';
const path = (end) => `/api/matches/${id}/${end}`;
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

let fan;
let admin;

const signup = (email, extra = {}) =>
  request(app).post('/api/auth/signup').send({ email, password, name: 'Tester', ...extra });

beforeAll(async () => {
  delete process.env.GEMINI_API_KEY; // tests must not spend AI quota
  await ensureMatch(id, 'Contract test');
  await playNextBall(id, { force: true });
  fan = (await signup(fanEmail, { role: 'ADMIN' })).body;
  admin = (await signup(adminEmail)).body;
  await prisma.user.update({ where: { email: adminEmail }, data: { role: 'ADMIN' } });
});

afterAll(async () => {
  await prisma.moderationLog.deleteMany({ where: { matchId: id } });
  await prisma.match.delete({ where: { id } });
  await prisma.user.deleteMany({ where: { email: { in: [fanEmail, adminEmail] } } });
  await prisma.$disconnect();
});

describe('health and auth', () => {
  it('GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).toEqual({ status: 'ok' });
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('signup returns a token and never lets a user pick a role', () => {
    expect(fan.token).toEqual(expect.any(String));
    expect(fan.user.role).toBe('FAN');
    expect(fan.user.passwordHash).toBeUndefined();
  });

  it('login returns a token and the user', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: fanEmail, password });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ token: expect.any(String), user: { email: fanEmail } });
  });
});

describe('match data', () => {
  it('GET /api/matches', async () => {
    const res = await request(app).get('/api/matches');
    expect(res.status).toBe(200);
  });

  it('balls?since= returns only newer balls, oldest first', async () => {
    await playNextBall(id, { force: true });
    await playNextBall(id, { force: true });
    const res = await request(app).get(path('balls?since=1'));
    expect(res.body.balls.map((b) => b.seq)).toEqual([2, 3]);
    expect(res.body.balls[0].type).toBe('ball');
  });
});

describe('fan actions', () => {
  it('accepts one prediction per over', async () => {
    const send = () =>
      request(app).post(path('predictions')).set(bearer(fan.token))
        .send({ innings: 1, over: 2, bucket: '6-10' });
    expect((await send()).status).toBe(201);
    expect((await send()).status).toBe(409);
  });

  it('GET leaderboard', async () => {
    expect((await request(app).get(path('leaderboard'))).status).toBe(200);
  });

  it('chat blocks abuse with 422 and limits to 5 messages in 10 seconds', async () => {
    const say = (text) => request(app).post(path('chat')).set(bearer(fan.token)).send({ text });
    expect((await say('you idiot')).status).toBe(422);
    for (let i = 0; i < 4; i += 1) expect((await say(`Go team ${i}`)).status).toBe(201);
    expect((await say('one too many')).status).toBe(429);
  });

  it('ask returns an answer', async () => {
    const res = await request(app).post(path('ask')).set(bearer(fan.token))
      .send({ question: 'Who is the top scorer?' });
    expect(res.body).toEqual({ answer: expect.any(String) });
  });
});

describe('simulate is for admins only', () => {
  const simulate = () => request(app).post(path('simulate'));

  it('rejects visitors and fans', async () => {
    expect((await simulate()).status).toBe(401);
    expect((await simulate().set(bearer(fan.token))).status).toBe(403);
  });

  it('lets an admin bowl a ball', async () => {
    expect((await simulate().set(bearer(admin.token))).status).toBe(200);
  });
});