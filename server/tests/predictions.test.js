import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { pointsFor } from '../src/engine/prediction.js';
import { prisma } from '../src/lib/prisma.js';
import { ensureMatch, playNextBall } from '../src/simulator/store.js';

const id = `pred-test-${Date.now()}`;
const email = `${id}@example.com`;
let token;

const predict = (over, bucket = '6-10') =>
  request(app)
    .post(`/api/matches/${id}/predictions`)
    .set('Authorization', `Bearer ${token}`)
    .send({ innings: 1, over, bucket });

beforeAll(async () => {
  await ensureMatch(id, 'Prediction test');
  await playNextBall(id, { force: true }); // over 1 has started
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email, password: 'CorrectHorse123', name: 'Predictor' });
  token = res.body.token;
});

afterAll(async () => {
  await prisma.match.delete({ where: { id } });
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

describe('predictions', () => {
  it('scores exact, neighbouring and far buckets', () => {
    expect([pointsFor('0-5', 5), pointsFor('6-10', 5), pointsFor('11+', 5)]).toEqual([10, 3, 0]);
  });

  it('rejects an over that has already started', async () => {
    expect((await predict(1)).status).toBe(409);
  });

  it('accepts only one of five simultaneous predictions', async () => {
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => predict(2)));
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409]);
  });

  it('scores the over when it ends and updates the leaderboard', async () => {
    let row;
    do {
      await playNextBall(id, { force: true });
      row = await prisma.prediction.findFirst({ where: { user: { email } } });
    } while (!row.settledAt);

    const balls = await prisma.ball.findMany({ where: { matchId: id, over: 2 } });
    const runs = balls.reduce((sum, b) => sum + b.batterRuns + b.extraRuns, 0);
    expect(row.actualRuns).toBe(runs);
    expect(row.points).toBe(pointsFor('6-10', runs));

    const res = await request(app).get(`/api/matches/${id}/leaderboard`);
    expect(res.body.leaderboard[0]).toMatchObject({ name: 'Predictor', points: row.points, rank: 1 });
  });
});