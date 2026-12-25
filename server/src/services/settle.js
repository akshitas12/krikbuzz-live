import { BUCKETS, pointsFor } from '../engine/prediction.js';

// Runs inside the ball transaction, so an over is scored exactly once
export async function settleOver(tx, inningsId, over) {
  const total = await tx.ball.aggregate({
    where: { inningsId, over },
    _sum: { batterRuns: true, extraRuns: true },
  });
  const runs = total._sum.batterRuns + total._sum.extraRuns;

  for (const bucket of BUCKETS) {
    await tx.prediction.updateMany({
      where: { inningsId, over, bucket, settledAt: null },
      data: { actualRuns: runs, points: pointsFor(bucket, runs), settledAt: new Date() },
    });
  }
}

// An over that never finishes is void: settled, with no points
export async function voidOpenPredictions(tx, inningsId) {
  await tx.prediction.updateMany({
    where: { inningsId, settledAt: null },
    data: { settledAt: new Date() },
  });
}