import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { commentOnOver, isSafeLine } from '../src/ai/commentary.js';
import { summariseInnings } from '../src/ai/summary.js';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { ensureMatch, playNextBall } from '../src/simulator/store.js';

const id = `ai-test-${Date.now()}`;
const email = `${id}@example.com`;
let token;
let inningsId;

const ask = (question) =>
  request(app)
    .post(`/api/matches/${id}/ask`)
    .set('Authorization', `Bearer ${token}`)
    .send({ question });

const aiReturns = (value) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] }),
  );

beforeAll(async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  await ensureMatch(id, 'AI test');
  for (let i = 0; i < 14; i += 1) inningsId = (await playNextBall(id, { force: true })).inningsId;
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ email, password: 'CorrectHorse123', name: 'Asker' });
  token = res.body.token;
});

afterEach(() => vi.restoreAllMocks());

afterAll(async () => {
  await prisma.inningsSummary.deleteMany({ where: { matchId: id } });
  await prisma.match.delete({ where: { id } });
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

describe('ask the match', () => {
  it('answers from the database', async () => {
    const match = await prisma.innings.findUnique({ where: { id: inningsId } });
    const res = await ask('How many wickets have fallen?');
    expect(res.status).toBe(200);
    expect(res.body.answer).toContain(`${match.wickets} wickets`);
  });

  it('refuses what the data cannot answer', async () => {
    expect((await ask('Who will win the toss?')).body.answer).toContain("don't have match data");
  });

  it('refuses safely when the AI is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    expect((await ask('Tell me about pineapples')).body.answer).toContain("don't have match data");
  });
});

describe('commentary and summary', () => {
  it('rejects invented events', () => {
    const dot = { batterRuns: 0, wicketType: null };
    expect(isSafeLine('What a huge six!', dot)).toBe(false);
    expect(isSafeLine('Quiet ball, nothing doing.', dot)).toBe(true);
  });

  it('stores only safe AI lines', async () => {
    const first = await prisma.ball.findFirst({ where: { inningsId, over: 1 }, orderBy: { seq: 'asc' } });
    aiReturns({ lines: [{ seq: first.seq, text: 'Play is under way.' }, { seq: 999999, text: 'Ghost ball.' }] });
    expect(await commentOnOver(inningsId, 1)).toEqual([{ ballSeq: first.seq, text: 'Play is under way.' }]);
  });

  it('ignores an AI summary with invented numbers', async () => {
    aiReturns({ summary: 'They smashed 987654 runs.' });
    const data = await summariseInnings(inningsId);
    expect(data.source).toBe('template');
    expect(data.highlights).toHaveLength(3);
  });
});