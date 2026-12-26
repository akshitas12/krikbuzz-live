import { prisma } from '../lib/prisma.js';
import { viewerCount } from '../realtime/viewers.js';
import { commentOnOver } from './commentary.js';
import { summariseInnings } from './summary.js';

const DAILY_LIMIT = 300; // leaves room in the free quota for chat and questions
let day = '';
let used = 0;

function hasQuota() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) [day, used] = [today, 0];
  if (used >= DAILY_LIMIT) return false;
  used += 1;
  return true;
}

async function run(ball) {
  const innings = await prisma.innings.findUnique({ where: { id: ball.inningsId } });
  const overEnded = ball.isLegal && ball.ballInOver === 6;
  if (!overEnded && !innings.complete) return;

  const watched = viewerCount(ball.matchId) > 0 && Boolean(process.env.GEMINI_API_KEY);
  if (innings.complete) await summariseInnings(innings.id, { useAi: watched && hasQuota() });
  if (watched && hasQuota()) await commentOnOver(innings.id, ball.over);
}

export function afterBall(ball) {
  if (process.env.NODE_ENV === 'test') return; // tests never spend real AI quota
  run(ball).catch((error) => console.error('AI background job failed:', error.message));
}