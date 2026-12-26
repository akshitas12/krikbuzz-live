import { prisma } from '../lib/prisma.js';
import { publishEvent } from '../realtime/bus.js';
import { askGemini } from './gemini.js';

const PROMPT = `You are a lively cricket commentator. For every ball in the data, write one line
of at most 20 words. Use only the facts given. Do not describe shots, fielders, crowds or
anything else that is not in the data. Do not state any score.
Vary your wording: start every line differently and reuse nothing from recentLines.
Reply with JSON: {"lines": [{"seq": number, "text": string}]}`;

const facts = (b) => ({
  seq: b.seq,
  batter: b.strikerName,
  bowler: b.bowlerName,
  runsOffBat: b.batterRuns,
  extra: b.extraType,
  wicket: b.wicketType && { type: b.wicketType, player: b.dismissedName },
});

// Rejects a line that claims something which did not happen on that ball
export function isSafeLine(text, ball) {
  if (typeof text !== 'string' || !text.trim() || text.length > 160) return false;
  if (/\d/.test(text)) return false;
  if (/\bsix\b|\bmaximum\b/i.test(text) && ball.batterRuns !== 6) return false;
  if (/\bfour\b|\bboundary\b/i.test(text) && ball.batterRuns !== 4) return false;
  if (/wicket!|\bout!|\bbowled him\b|\bcaught\b|\blbw\b|\bdismiss/i.test(text) && !ball.wicketType) return false;
  return true;
}

// One request per over keeps us inside the free limit
export async function commentOnOver(inningsId, over) {
  const balls = await prisma.ball.findMany({ where: { inningsId, over }, orderBy: { seq: 'asc' } });
  if (!balls.length) return [];

    // Show the AI its earlier lines so it does not repeat them
  const recent = await prisma.ball.findMany({
    where: { inningsId, commentary: { not: null } },
    orderBy: { seq: 'desc' },
    take: 12,
  });
  const data = { balls: balls.map(facts), recentLines: recent.map((b) => b.commentary) };
  const answer = await askGemini(PROMPT, data, 8000, 2);
  const items = [];

  for (const line of answer.lines ?? []) {
    const ball = balls.find((b) => b.seq === line.seq);
    if (!ball || !isSafeLine(line.text, ball)) continue; // keep the template line
    await prisma.ball.update({ where: { id: ball.id }, data: { commentary: line.text.trim() } });
    items.push({ ballSeq: ball.seq, text: line.text.trim() });
  }

  if (items.length) publishEvent({ type: 'commentary', matchId: balls[0].matchId, items });
  return items;
}