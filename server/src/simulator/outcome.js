// Picks a random but realistic T20 delivery. Weights add up to 100.
const OUTCOMES = [
  [32, { batterRuns: 0 }],
  [33, { batterRuns: 1 }],
  [7, { batterRuns: 2 }],
  [1, { batterRuns: 3 }],
  [11, { batterRuns: 4 }],
  [5, { batterRuns: 6 }],
  [4, { extraType: 'wide', extraRuns: 1 }],
  [1, { extraType: 'noball', extraRuns: 1 }],
  [1, { extraType: 'legbye', extraRuns: 1 }],
  [5, { wicket: true }],
];

export function generateDelivery(innings, random = Math.random) {
  let roll = random() * 100;
  const [, outcome] = OUTCOMES.find(([weight]) => (roll -= weight) < 0) ?? OUTCOMES[0];

  if (!outcome.wicket) return { ...outcome };

  const types = innings.freeHit ? ['runout'] : ['bowled', 'caught', 'caught', 'lbw', 'runout'];
  const type = types[Math.floor(random() * types.length)];

  // On a free hit only a run out can dismiss, and it should be rare
  if (innings.freeHit && random() < 0.8) return { batterRuns: 1 };

  const end = type === 'runout' && random() < 0.5 ? 'nonStriker' : 'striker';
  return { wicket: { type, end } };
}