import { buildScorecard } from '../engine/scorecard.js';
import { prisma } from '../lib/prisma.js';
import { TEAMS } from '../simulator/teams.js';
import { askGemini } from './gemini.js';

const PROMPT = `Write a two-sentence cricket innings summary using only the facts given.
Do not add any number, player or event that is not in them. Reply with JSON: {"summary": string}`;

// All figures are calculated here, never by the AI
export function inningsFacts(team, balls) {
  const card = buildScorecard(balls);
  const batter = [...card.batting].sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0];
  const bowler = [...card.bowling].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)[0];

  const overs = new Map();
  for (const ball of balls) {
    const over = overs.get(ball.over) ?? { over: ball.over, runs: 0, wickets: 0 };
    over.runs += ball.batterRuns + ball.extraRuns;
    over.wickets += ball.wicketType ? 1 : 0;
    overs.set(ball.over, over);
  }
  // Impact: a wicket counts as much as ten runs
  const impact = (o) => o.runs + o.wickets * 10;
  const bigOver = [...overs.values()].sort((a, b) => impact(b) - impact(a))[0];

  return {
    team,
    total: `${card.runs}/${card.wickets}`,
    overs: card.overs,
    highlights: [
      `Top scorer: ${batter.name}, ${batter.runs} from ${batter.balls} balls`,
      `Best bowler: ${bowler.name}, ${bowler.wickets} for ${bowler.runs}`,
      `Most impactful over: over ${bigOver.over}, ${bigOver.runs} runs and ${bigOver.wickets} ${bigOver.wickets === 1 ? 'wicket' : 'wickets'}`,
    ],
  };
}

const numbers = (text) => text.match(/\d+/g) ?? [];

export async function summariseInnings(inningsId, { useAi = true } = {}) {
  const innings = await prisma.innings.findUnique({
    where: { id: inningsId },
    include: { game: true, balls: { orderBy: { seq: 'asc' } } },
  });
  const facts = inningsFacts(TEAMS[innings.battingTeam].name, innings.balls);
  let summary = `${facts.team} made ${facts.total} in ${facts.overs} overs.`;
  let source = 'template';

  if (useAi && process.env.GEMINI_API_KEY) {
    try {
      const answer = await askGemini(PROMPT, facts, 8000, 2);
      const known = new Set(numbers(JSON.stringify(facts)));
      // Accept the text only if every number in it came from our facts
      if (typeof answer.summary === 'string' && numbers(answer.summary).every((n) => known.has(n))) {
        summary = answer.summary;
        source = 'ai';
      }
    } catch (error) {
      console.error('AI summary unavailable:', error.message);
    }
  }

  const data = { ...facts, summary, source, gameNo: innings.game.number, inningsNo: innings.number };
  await prisma.inningsSummary.upsert({
    where: { inningsId },
    update: { data },
    create: { inningsId, matchId: innings.game.matchId, data },
  });
  return data;
}