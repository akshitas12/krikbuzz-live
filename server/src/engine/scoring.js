export const MAX_LEGAL_BALLS = 120; // 20 overs
export const MAX_WICKETS = 10;

export function newInnings(number = 1, target = null) {
  return {
    number,
    target,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    striker: 0, // batting order positions 0 to 10
    nonStriker: 1,
    nextBatter: 2,
    freeHit: false,
    complete: false,
  };
}

export function formatOvers(legalBalls) {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

// Takes the current innings and one delivery, returns the new innings and the ball record.
export function applyDelivery(innings, delivery) {
  if (innings.complete) throw new Error('Innings is already complete');

  const { batterRuns = 0, extraType = null, extraRuns = 0, wicket = null } = delivery;
  const isLegal = extraType !== 'wide' && extraType !== 'noball';
  const next = { ...innings };

  const ball = {
    over: Math.floor(innings.legalBalls / 6) + 1,
    ballInOver: (innings.legalBalls % 6) + 1,
    striker: innings.striker,
    nonStriker: innings.nonStriker,
    batterRuns,
    extraType,
    extraRuns,
    isLegal,
    wicketType: wicket?.type ?? null,
    dismissed: null,
    bowlerRuns: batterRuns + (isLegal ? 0 : extraRuns),
  };

  next.runs += batterRuns + extraRuns;
  if (isLegal) next.legalBalls += 1;

  // A free hit stays until a legal ball has been bowled
  if (extraType === 'noball') next.freeHit = true;
  else if (isLegal) next.freeHit = false;

  // Batters change ends after an odd number of runs actually run
  const ran = extraType === 'wide' ? extraRuns - 1
    : extraType === 'bye' || extraType === 'legbye' ? extraRuns
    : batterRuns;
  if (ran % 2 === 1) [next.striker, next.nonStriker] = [next.nonStriker, next.striker];

  if (wicket) {
    const end = wicket.end === 'nonStriker' ? 'nonStriker' : 'striker';
    ball.dismissed = next[end];
    next.wickets += 1;
    if (next.wickets < MAX_WICKETS) {
      next[end] = next.nextBatter;
      next.nextBatter += 1;
    }
  }

  if (isLegal && next.legalBalls % 6 === 0) {
    [next.striker, next.nonStriker] = [next.nonStriker, next.striker];
  }

  next.complete =
    next.wickets >= MAX_WICKETS ||
    next.legalBalls >= MAX_LEGAL_BALLS ||
    (next.target !== null && next.runs >= next.target);

  return { innings: next, ball };
}