import { describe, expect, it } from 'vitest';
import { applyDelivery, formatOvers, newInnings } from '../src/engine/scoring.js';
import { generateDelivery } from '../src/simulator/outcome.js';

const play = (innings, delivery) => applyDelivery(innings, delivery).innings;

describe('scoring engine', () => {
  it('counts a wide as a run but not as a ball', () => {
    const next = play(newInnings(), { extraType: 'wide', extraRuns: 1 });
    expect(next).toMatchObject({ runs: 1, legalBalls: 0 });
  });

  it('gives a free hit after a no-ball', () => {
    const next = play(newInnings(), { extraType: 'noball', extraRuns: 1, batterRuns: 4 });
    expect(next).toMatchObject({ runs: 5, legalBalls: 0, freeHit: true });
  });

  it('does not charge leg-byes to the bowler', () => {
    const { ball } = applyDelivery(newInnings(), { extraType: 'legbye', extraRuns: 1 });
    expect(ball.bowlerRuns).toBe(0);
  });

  it('swaps strike on a single and again at the end of the over', () => {
    let innings = play(newInnings(), { batterRuns: 1 });
    expect(innings.striker).toBe(1);
    for (let i = 0; i < 5; i += 1) innings = play(innings, {});
    expect(innings.striker).toBe(0);
    expect(formatOvers(innings.legalBalls)).toBe('1.0');
  });

  it('brings in the next batter after a wicket', () => {
    const next = play(newInnings(), { wicket: { type: 'bowled' } });
    expect(next).toMatchObject({ wickets: 1, striker: 2 });
  });

  it('ends the innings when the target is reached', () => {
    const next = play(newInnings(2, 4), { batterRuns: 4 });
    expect(next.complete).toBe(true);
  });

  it('always finishes a random innings within the limits', () => {
    for (let n = 0; n < 500; n += 1) {
      let innings = newInnings();
      while (!innings.complete) innings = play(innings, generateDelivery(innings));
      expect(innings.wickets).toBeLessThanOrEqual(10);
      expect(innings.legalBalls).toBeLessThanOrEqual(120);
    }
  });
});