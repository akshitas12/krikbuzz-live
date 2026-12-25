import { prisma } from '../lib/prisma.js';

export async function getLeaderboard(matchId) {
  const predictions = await prisma.prediction.findMany({
    where: { points: { not: null }, innings: { game: { matchId } } },
    orderBy: [{ settledAt: 'asc' }, { createdAt: 'asc' }],
    select: { userId: true, points: true, user: { select: { name: true } } },
  });

  const fans = new Map();
  for (const { userId, points, user } of predictions) {
    const fan = fans.get(userId)
      ?? { userId, name: user.name, points: 0, correct: 0, total: 0, streak: 0, bestStreak: 0 };
    fan.points += points;
    fan.total += 1;
    if (points === 10) {
      fan.correct += 1;
      fan.streak += 1;
      fan.bestStreak = Math.max(fan.bestStreak, fan.streak);
    } else {
      fan.streak = 0;
    }
    fans.set(userId, fan);
  }

  return [...fans.values()]
    .sort((a, b) => b.points - a.points || b.correct - a.correct || a.name.localeCompare(b.name))
    .map(({ streak, ...fan }, index) => ({
      rank: index + 1,
      ...fan,
      accuracy: Math.round((fan.correct * 100) / fan.total),
    }));
}