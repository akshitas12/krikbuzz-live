import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { moderate } from '../src/ai/moderation.js';

// Runs without the AI, so it proves what the backup filter does on its own
describe('chat filter when the AI is unavailable', () => {
  const key = process.env.GEMINI_API_KEY;
  beforeAll(() => delete process.env.GEMINI_API_KEY);
  afterAll(() => {
    if (key) process.env.GEMINI_API_KEY = key;
  });

  it.each([
    'nobody wants you here, you are worthless',
    'you are worthless , you are not needed here',
    "you're such a loser",
    'go die',
  ])('blocks "%s"', async (text) => {
    expect((await moderate(text)).allowed).toBe(false);
  });

  it.each(['what a useless shot', 'you are on fire today', 'we need a wicket', 'go Comets!'])(
    'allows "%s"',
    async (text) => {
      expect((await moderate(text)).allowed).toBe(true);
    },
  );
});