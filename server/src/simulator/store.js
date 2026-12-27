import { afterBall } from '../ai/afterBall.js';
import { applyDelivery } from '../engine/scoring.js';
import { prisma } from '../lib/prisma.js';
import { publishBall } from '../realtime/bus.js';
import { formatBall } from './format.js';
import { generateDelivery } from './outcome.js';
import { TEAMS } from './teams.js';
import { settleOver, voidOpenPredictions } from '../services/settle.js';
import { notifyWicket } from '../services/notify.js';

const MIN_GAP_MS = 2000;

export async function ensureMatch(id = 'demo', name = 'Comets vs Strikers') {
  await prisma.match.upsert({ where: { id }, update: {}, create: { id, name } });
}

// Returns the innings being played, creating the next innings or game if needed
async function currentInnings(tx, matchId) {
  const game = await tx.game.findFirst({
    where: { matchId },
    orderBy: { number: 'desc' },
    include: { innings: { orderBy: { number: 'asc' } } },
  });
  const last = game?.innings.at(-1);

  if (last && !last.complete) return { game, innings: last };

  if (last?.number === 1) {
    const innings = await tx.innings.create({
      data: { gameId: game.id, number: 2, battingTeam: 1 - last.battingTeam, target: last.runs + 1 },
    });
    return { game, innings };
  }

  const next = await tx.game.create({
    data: {
      matchId,
      number: (game?.number ?? 0) + 1,
      innings: { create: { number: 1, battingTeam: 0 } },
    },
    include: { innings: true },
  });
  return { game: next, innings: next.innings[0] };
}

function resultText(innings) {
  const chasing = TEAMS[innings.battingTeam].name;
  if (innings.runs >= innings.target) return `${chasing} won`;
  if (innings.runs === innings.target - 1) return 'Match tied';
  return `${TEAMS[1 - innings.battingTeam].name} won`;
}

export async function playNextBall(matchId, { force = false } = {}) {
  const startedAt = new Date();

  const saved = await prisma.$transaction(async (tx) => {
    // Lock the match row so only one writer can create a ball at a time
    await tx.$queryRaw`SELECT id FROM "Match" WHERE id = ${matchId} FOR UPDATE`;
    const match = await tx.match.findUniqueOrThrow({ where: { id: matchId } });

    if (!force && match.lastBallAt && startedAt - match.lastBallAt < MIN_GAP_MS) return null;

    const { game, innings } = await currentInnings(tx, matchId);
    const result = applyDelivery(innings, generateDelivery(innings));
    const { innings: after, ball } = result;

    const batting = TEAMS[innings.battingTeam].players;
    const bowling = TEAMS[1 - innings.battingTeam].players;
    const seq = match.lastSeq + 1;

    const matchResult = after.complete && innings.number === 2 ? resultText(after) : null;

    const row = await tx.ball.create({
      data: {
        matchId,
        seq,
        inningsId: innings.id,
        gameNo: game.number,
        inningsNo: innings.number,
        over: ball.over,
        ballInOver: ball.ballInOver,
        strikerName: batting[ball.striker],
        nonStrikerName: batting[ball.nonStriker],
        bowlerName: bowling[6 + ((ball.over - 1) % 5)], // five bowlers take turns
        batterRuns: ball.batterRuns,
        extraType: ball.extraType,
        extraRuns: ball.extraRuns,
        isLegal: ball.isLegal,
        wicketType: ball.wicketType,
        dismissedName: ball.dismissed === null ? null : batting[ball.dismissed],
        totalRuns: after.runs,
        totalWickets: after.wickets,
        target: innings.target,
        result: matchResult,
      },
    });

    const { id, gameId, number, battingTeam, target, ...progress } = after;
    await tx.innings.update({ where: { id }, data: progress });

        // Score predictions when an over ends; cancel the rest when the innings ends
    if (ball.isLegal && after.legalBalls % 6 === 0) await settleOver(tx, id, ball.over);
    if (after.complete) await voidOpenPredictions(tx, id);

    if (matchResult) {
      await tx.game.update({ where: { id: game.id }, data: { result: matchResult } });
    }

    await tx.match.update({ where: { id: matchId }, data: { lastSeq: seq, lastBallAt: startedAt } });
    return row;
  }, { maxWait: 5000, timeout: 10000 });

  // Publish only after the ball is safely saved
    if (saved) {
    publishBall(formatBall(saved));
    afterBall(saved);
    
        if (saved.wicketType && matchId === 'demo') {
      notifyWicket(saved).catch((error) => console.error('Wicket alert failed:', error.message));
    }// AI work runs in the background and never delays the score
  }
  return saved;
}