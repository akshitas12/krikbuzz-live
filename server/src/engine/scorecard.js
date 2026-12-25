import { formatOvers } from './scoring.js';

// Builds batting and bowling figures from the saved balls of one innings
export function buildScorecard(balls) {
  const batters = new Map();
  const bowlers = new Map();
  const overs = new Map();
  const extras = { wides: 0, noBalls: 0, legByes: 0, byes: 0, total: 0 };
  const fallOfWickets = [];
  let partnership = { runs: 0, balls: 0 };
  let runs = 0;
  let legalBalls = 0;

  function batter(name) {
    if (!batters.has(name)) {
      batters.set(name, { name, runs: 0, balls: 0, fours: 0, sixes: 0, dismissal: null });
    }
    return batters.get(name);
  }

  function bowler(name) {
    if (!bowlers.has(name)) bowlers.set(name, { name, balls: 0, runs: 0, wickets: 0, maidens: 0 });
    return bowlers.get(name);
  }

  for (const ball of balls) {
    const striker = batter(ball.strikerName);
    batter(ball.nonStrikerName);
    const current = bowler(ball.bowlerName);
    const wideOrNoBall = ball.extraType === 'wide' || ball.extraType === 'noball';
    const conceded = ball.batterRuns + (wideOrNoBall ? ball.extraRuns : 0);

    striker.runs += ball.batterRuns;
    if (ball.extraType !== 'wide') striker.balls += 1;
    if (ball.batterRuns === 4) striker.fours += 1;
    if (ball.batterRuns === 6) striker.sixes += 1;

    current.runs += conceded;
    if (ball.isLegal) {
      current.balls += 1;
      legalBalls += 1;
    }

    // A maiden is a full over by one bowler with nothing conceded
    const key = `${ball.over}|${ball.bowlerName}`;
    const over = overs.get(key) ?? { legal: 0, conceded: 0 };
    over.legal += ball.isLegal ? 1 : 0;
    over.conceded += conceded;
    overs.set(key, over);
    if (ball.isLegal && over.legal === 6 && over.conceded === 0) current.maidens += 1;

    if (ball.extraType === 'wide') extras.wides += ball.extraRuns;
    if (ball.extraType === 'noball') extras.noBalls += ball.extraRuns;
    if (ball.extraType === 'legbye') extras.legByes += ball.extraRuns;
    if (ball.extraType === 'bye') extras.byes += ball.extraRuns;
    extras.total += ball.extraRuns;

    const ballRuns = ball.batterRuns + ball.extraRuns;
    runs += ballRuns;
    partnership.runs += ballRuns;
    if (ball.isLegal) partnership.balls += 1;

    if (ball.wicketType) {
      const byBowler = ball.wicketType !== 'runout';
      batter(ball.dismissedName).dismissal = byBowler
        ? `${ball.wicketType} b ${ball.bowlerName}`
        : 'run out';
      if (byBowler) current.wickets += 1;
      fallOfWickets.push({
        wicket: fallOfWickets.length + 1,
        score: runs,
        over: formatOvers(legalBalls),
        player: ball.dismissedName,
      });
      partnership = { runs: 0, balls: 0 };
    }
  }

  return {
    runs,
    wickets: fallOfWickets.length,
    overs: formatOvers(legalBalls),
    batting: [...batters.values()],
    bowling: [...bowlers.values()].map(({ balls: bowled, ...rest }) => ({
      ...rest,
      overs: formatOvers(bowled),
      economy: bowled ? ((rest.runs * 6) / bowled).toFixed(2) : '-',
    })),
    extras,
    fallOfWickets,
    partnership,
  };
}