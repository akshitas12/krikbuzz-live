import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { ensureMatch } from '../src/simulator/store.js';

const id = `chat-test-${Date.now()}`;
const tokens = [];

const chat = (user, text) =>
  request(app)
    .post(`/api/matches/${id}/chat`)
    .set('Authorization', `Bearer ${tokens[user]}`)
    .send({ text });

// Pretend answers from Gemini, so tests use no real quota
const aiSays = (abusive) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ abusive }) }] } }] }),
  );

beforeAll(async () => {
  process.env.GEMINI_API_KEY = 'test-key';
  await ensureMatch(id, 'Chat test');
  for (let i = 0; i < 2; i += 1) {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ email: `${id}-${i}@example.com`, password: 'CorrectHorse123', name: `Fan ${i}` });
    tokens.push(res.body.token);
  }
});

afterEach(() => vi.restoreAllMocks());

afterAll(async () => {
  await prisma.moderationLog.deleteMany({ where: { matchId: id } });
  await prisma.match.delete({ where: { id } });
  await prisma.user.deleteMany({ where: { email: { startsWith: id } } });
  await prisma.$disconnect();
});

describe('fan zone', () => {
  it('posts a clean message', async () => {
    aiSays(false);
    expect((await chat(0, 'What a shot!')).status).toBe(201);
  });

  it('rejects abuse caught by the local filter', async () => {
    expect((await chat(0, 'you 1d10t')).status).toBe(422);
  });

  it('rejects abuse caught by the AI', async () => {
    aiSays(true);
    expect((await chat(0, 'something nasty')).status).toBe(422);
  });

  it('still works when the AI is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    expect((await chat(0, 'Come on Comets')).status).toBe(201);
  });

  it('allows five messages in ten seconds, not six', async () => {
    aiSays(false);
    const statuses = [];
    for (let i = 0; i < 6; i += 1) statuses.push((await chat(1, `message ${i}`)).status);
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
  });

  it('counts a reaction once per fan per ball', async () => {
    const react = () =>
      request(app)
        .post(`/api/matches/${id}/reactions`)
        .set('Authorization', `Bearer ${tokens[0]}`)
        .send({ type: 'fire' });
    expect((await react()).body.counts).toEqual({ fire: 1 });
    expect((await react()).status).toBe(409);
  });
});