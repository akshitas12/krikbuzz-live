// The public shape of a ball, used by REST now and WebSocket later
export function formatBall(ball) {
  return {
    type: 'ball',
    seq: ball.seq,
    matchId: ball.matchId,
    gameNo: ball.gameNo,
    innings: ball.inningsNo,
    over: ball.over,
    ball: ball.ballInOver,
    batterRuns: ball.batterRuns,
    extraType: ball.extraType,
    extraRuns: ball.extraRuns,
    isLegal: ball.isLegal,
    wicket: ball.wicketType ? { type: ball.wicketType, player: ball.dismissedName } : null,
    striker: { name: ball.strikerName },
    nonStriker: { name: ball.nonStrikerName },
    bowler: { name: ball.bowlerName },
    score: { runs: ball.totalRuns, wickets: ball.totalWickets },
  };
}