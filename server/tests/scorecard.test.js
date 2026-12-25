import { describe, expect, it } from 'vitest';
import { buildScorecard } from '../src/engine/scorecard.js';
import { applyDelivery, formatOvers, newInnings } from '../src/engine/scoring.js';
import { generateDelivery } from '../src/simulator/outcome.js';

// Plays a random innings and returns balls shaped like database rows
function randomInnings() {
  let innings = newInnings();
  const balls = [];
  while (!innings.complete) {
    const { innings: next, ball } = applyDelivery(innings, generateDelivery(innings));
    balls.push({
      ...ball,
      strikerName: `bat${ball.striker}`,
      nonStrikerName: `bat${ball.nonStriker}`,
      bowlerName: `bowl${(ball.over - 1) % 5}`,
      dismissedName: ball.dismissed === null ? null : `bat${ball.dismissed}`,
    });
    innings = next;
  }
  return { innings, balls };
}

const sum = (list, key) => list.reduce((total, item) => total + item[key], 0);

describe('scorecard', () => {
  it('always agrees with the scoring engine', () => {
    for (let n = 0; n < 200; n += 1) {
      const { innings, balls } = randomInnings();
      const card = buildScorecard(balls);
      expect(card.runs).toBe(innings.runs);
      expect(card.wickets).toBe(innings.wickets);
      expect(card.overs).toBe(formatOvers(innings.legalBalls));
      expect(sum(card.batting, 'runs') + card.extras.total).toBe(innings.runs);
      expect(sum(card.bowling, 'runs') + card.extras.legByes + card.extras.byes).toBe(innings.runs);
    }
  });
});