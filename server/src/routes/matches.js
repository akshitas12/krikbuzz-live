import { buildScorecard } from '../engine/scorecard.js';
import { Router } from 'express';
import { formatOvers } from '../engine/scoring.js';
import { prisma } from '../lib/prisma.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { formatBall } from '../simulator/format.js';
import { playNextBall } from '../simulator/store.js';
import { TEAMS } from '../simulator/teams.js';

const router = Router();

function notFound(res) {
  return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Match not found' } });
}

router.get('/', async (req, res) => {
  const matches = await prisma.match.findMany({
    select: { id: true, name: true, lastSeq: true },
  });
  res.json({ matches });
});

// Snapshot for the screen: current score and the last six balls
router.get('/:id/state', async (req, res) => {
  const match = await prisma.match.findUnique({ where: { id: req.params.id } });
  if (!match) return notFound(res);

  const balls = await prisma.ball.findMany({
    where: { matchId: match.id },
    orderBy: { seq: 'desc' },
    take: 36,
    include: { innings: { include: { game: true } } },
  });
  const latest = balls[0];

  res.json({
    lastSeq: latest?.seq ?? 0,
    score: latest && {
      battingTeam: TEAMS[latest.innings.battingTeam].name,
      gameNo: latest.gameNo,
      innings: latest.inningsNo,
      runs: latest.innings.runs,
      wickets: latest.innings.wickets,
      overs: formatOvers(latest.innings.legalBalls),
      target: latest.innings.target,
      result: latest.innings.game.result,
    },
    recent: balls.reverse().map(formatBall),
  });
});

// Scorecard of the game being played, one entry per innings
router.get('/:id/scorecard', async (req, res) => {
  const match = await prisma.match.findUnique({ where: { id: req.params.id } });
  if (!match) return notFound(res);

  const game = await prisma.game.findFirst({
    where: { matchId: match.id },
    orderBy: { number: 'desc' },
    include: {
      innings: {
        orderBy: { number: 'asc' },
        include: { balls: { orderBy: { seq: 'asc' } } },
      },
    },
  });

  const innings = (game?.innings ?? []).map((row) => {
    const players = TEAMS[row.battingTeam].players;
    const card = buildScorecard(row.balls);
    const atCrease = row.complete ? [] : [players[row.striker], players[row.nonStriker]];

    // A new batter may not have faced a ball yet
    for (const name of atCrease) {
      if (!card.batting.some((b) => b.name === name)) {
        card.batting.push({ name, runs: 0, balls: 0, fours: 0, sixes: 0, dismissal: null });
      }
    }

    return {
      ...card,
      number: row.number,
      team: TEAMS[row.battingTeam].name,
      striker: atCrease[0] ?? null,
      nonStriker: atCrease[1] ?? null,
      bowler: row.complete ? null : row.balls.at(-1)?.bowlerName ?? null,
      yetToBat: players.filter((name) => !card.batting.some((b) => b.name === name)),
    };
  });

  res.json({ innings });
});

router.get('/:id/balls', async (req, res) => {
  const since = Number(req.query.since ?? 0);
  if (!Number.isSafeInteger(since) || since < 0 || since > 2147483647) {
    return res.status(400).json({ error: { code: 'BAD_SINCE', message: 'since must be a whole number' } });
  }

  const match = await prisma.match.findUnique({ where: { id: req.params.id } });
  if (!match) return notFound(res);

  const balls = await prisma.ball.findMany({
    where: { matchId: match.id, seq: { gt: since } },
    orderBy: { seq: 'asc' },
  });
  res.json({ balls: balls.map(formatBall) });
});

router.post('/:id/simulate', requireAuth, requireAdmin, async (req, res) => {
  const match = await prisma.match.findUnique({ where: { id: req.params.id } });
  if (!match) return notFound(res);

  const ball = await playNextBall(match.id, { force: true });
  res.json({ ball: formatBall(ball) });
});

export default router;