import { prisma } from '../lib/prisma.js';
import { viewerCount } from '../realtime/viewers.js';
import { commentOnOver } from './commentary.js';
import { summariseInnings } from './summary.js';

// The free AI quota is small, and chat moderation and questions need it most
const DAILY_LIMIT = 100;
const GAP_MS = 60_000; // at most one commentary request a minute
const PAUSE_MS = 15 * 60_000; // rest after Gemini says the limit is reached
let day = '';
let used = 0;
let pausedUntil = 0;
let lastCommentary = 0;

function hasQuota() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) [day, used] = [today, 0];
  if (used >= DAILY_LIMIT || Date.now() < pausedUntil) return false;
  used += 1;
  return true;
}

async function run(ball) {
  const innings = await prisma.innings.findUnique({ where: { id: ball.inningsId } });
  const overEnded = ball.isLegal && ball.ballInOver === 6;
  if (!overEnded && !innings.complete) return;

  const watched = viewerCount(ball.matchId) > 0 && Boolean(process.env.GEMINI_API_KEY);
  if (innings.complete) await summariseInnings(innings.id, { useAi: watched && hasQuota() });
  if (watched && Date.now() - lastCommentary >= GAP_MS && hasQuota()) {
    lastCommentary = Date.now();
    await commentOnOver(innings.id, ball.over);
  }
}

export function afterBall(ball) {
  if (process.env.NODE_ENV === 'test') return; // tests never spend real AI quota
  run(ball).catch((error) => {
    if (error.message.includes('429')) pausedUntil = Date.now() + PAUSE_MS;
    console.error('AI background job failed:', error.message);
  });
}