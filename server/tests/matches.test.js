import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { ensureMatch, playNextBall } from '../src/simulator/store.js';

const id = `test-${Date.now()}`;

beforeAll(async () => {
  await ensureMatch(id, 'Test match');
  for (let i = 0; i < 8; i += 1) await playNextBall(id, { force: true });
});

afterAll(async () => {
  await prisma.match.delete({ where: { id } });
  await prisma.$disconnect();
});

describe('ball history', () => {
  it('returns only newer balls, in order', async () => {
    const res = await request(app).get(`/api/matches/${id}/balls?since=3`);
    expect(res.status).toBe(200);
    expect(res.body.balls.map((b) => b.seq)).toEqual([4, 5, 6, 7, 8]);
  });

  it('never repeats a sequence number when called at the same time', async () => {
    await Promise.all([1, 2, 3].map(() => playNextBall(id, { force: true })));
    const res = await request(app).get(`/api/matches/${id}/balls?since=8`);
    expect(res.body.balls.map((b) => b.seq)).toEqual([9, 10, 11]);
  });

  it('blocks simulate without a login', async () => {
    const res = await request(app).post(`/api/matches/${id}/simulate`);
    expect(res.status).toBe(401);
  });
});