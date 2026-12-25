import { Router } from 'express';
import { BUCKETS } from '../engine/prediction.js';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { getLeaderboard } from '../services/leaderboard.js';

const router = Router();

function fail(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

// The only over open for predictions is the next one that has not started
async function openOver(db, matchId) {
  const game = await db.game.findFirst({
    where: { matchId },
    orderBy: { number: 'desc' },
    include: { innings: { orderBy: { number: 'desc' }, take: 1 } },
  });
  const innings = game?.innings[0];
  if (!innings || innings.complete) return null;

  const last = await db.ball.findFirst({
    where: { inningsId: innings.id },
    orderBy: { seq: 'desc' },
    select: { over: true },
  });
  const over = (last?.over ?? 0) + 1;

  return over <= 20 ? { inningsId: innings.id, innings: innings.number, over } : null;
}

router.post('/:id/predictions', requireAuth, async (req, res) => {
  const { innings, over, bucket } = req.body ?? {};
  if (![1, 2].includes(innings) || !Number.isInteger(over) || over < 1 || over > 20 || !BUCKETS.includes(bucket)) {
    return fail(res, 400, 'BAD_PREDICTION', 'Send innings (1 or 2), over (1 to 20) and a bucket');
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // A shared lock: fans do not block each other, but no ball can be saved meanwhile
      const locked = await tx.$queryRaw`SELECT id FROM "Match" WHERE id = ${req.params.id} FOR SHARE`;
      if (!locked.length) return { status: 404 };

      const open = await openOver(tx, req.params.id);
      if (!open || open.innings !== innings || open.over !== over) return { status: 409 };

      const prediction = await tx.prediction.create({
        data: { userId: req.user.id, inningsId: open.inningsId, over, bucket },
      });
      return { status: 201, prediction };
    }, { maxWait: 5000, timeout: 10000 });

    if (result.status === 404) return fail(res, 404, 'NOT_FOUND', 'Match not found');
    if (result.status === 409) return fail(res, 409, 'OVER_LOCKED', 'That over is not open for predictions');
    res.status(201).json({ prediction: { id: result.prediction.id, innings, over, bucket } });
  } catch (error) {
    if (error.code === 'P2002') {
      return fail(res, 409, 'ALREADY_PREDICTED', 'You already predicted this over');
    }
    throw error;
  }
});

// The open over and this fan's history
router.get('/:id/predictions', requireAuth, async (req, res) => {
  const open = await openOver(prisma, req.params.id);
  const rows = await prisma.prediction.findMany({
    where: { userId: req.user.id, innings: { game: { matchId: req.params.id } } },
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: { innings: { include: { game: true } } },
  });

  res.json({
    open: open && { innings: open.innings, over: open.over },
    predictions: rows.map((row) => ({
      id: row.id,
      gameNo: row.innings.game.number,
      innings: row.innings.number,
      over: row.over,
      bucket: row.bucket,
      actualRuns: row.actualRuns,
      points: row.points,
      status: !row.settledAt ? 'pending' : row.points === null ? 'void' : 'scored',
    })),
  });
});

// Anyone can view; a logged-in fan also gets their own position
const optionalAuth = (req, res, next) =>
  req.headers.authorization ? requireAuth(req, res, next) : next();

router.get('/:id/leaderboard', optionalAuth, async (req, res) => {
  const match = await prisma.match.findUnique({ where: { id: req.params.id } });
  if (!match) return fail(res, 404, 'NOT_FOUND', 'Match not found');

  const ranking = await getLeaderboard(match.id);
  res.json({
    leaderboard: ranking.slice(0, 50),
    me: ranking.find((fan) => fan.userId === req.user?.id) ?? null,
  });
});

export default router;