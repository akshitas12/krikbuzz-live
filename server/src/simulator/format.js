import { templateLine } from '../ai/templates.js';
import { formatOvers } from '../engine/scoring.js';
import { TEAMS } from './teams.js';

// The public shape of a ball, used by REST and WebSocket
export function formatBall(ball) {
  const legalBalls = (ball.over - 1) * 6 + ball.ballInOver - (ball.isLegal ? 0 : 1);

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
    score: {
      battingTeam: TEAMS[ball.inningsNo - 1].name,
      runs: ball.totalRuns,
      wickets: ball.totalWickets,
      overs: formatOvers(legalBalls),
      target: ball.target,
    },
    result: ball.result,
        commentary: ball.commentary ?? templateLine(ball),
  };
}