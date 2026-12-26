import { prisma } from '../lib/prisma.js';

export const REACTIONS = ['fire', 'clap', 'love', 'shock', 'party'];
const RECENT_BALLS = 30;
const TRENDING_BALLS = 6;

async function count(matchId, fromSeq) {
  const rows = await prisma.reaction.groupBy({
    by: ['type'],
    where: { matchId, ballSeq: { gt: fromSeq } },
    _count: true,
  });
  return Object.fromEntries(rows.map((row) => [row.type, row._count]));
}

const top = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
const sum = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);

export async function fanPulse(matchId, lastSeq) {
  const [counts, latest] = await Promise.all([
    count(matchId, lastSeq - RECENT_BALLS),
    count(matchId, lastSeq - TRENDING_BALLS),
  ]);
  const hot = sum(latest);

  return {
    counts,
    total: sum(counts),
    popular: top(counts),
    trending: top(latest),
    excitement: hot >= 10 ? 'Electric' : hot > 0 ? 'Warming up' : 'Quiet',
  };
}