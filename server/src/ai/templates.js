// Commentary built only from ball data. Used at once, and whenever AI is unavailable.
export function templateLine(ball) {
  const { bowlerName: bowler, strikerName: batter } = ball;

  if (ball.wicketType === 'runout') return `Run out! ${ball.dismissedName} has to go.`;
  if (ball.wicketType) return `Wicket! ${bowler} gets ${ball.dismissedName}, ${ball.wicketType}.`;
  if (ball.extraType === 'wide') return `Wide from ${bowler}.`;
  if (ball.extraType === 'noball') return `No-ball from ${bowler}. Free hit next.`;
  if (ball.extraType) return `${ball.extraRuns} leg-bye as ${bowler} hits the pads.`;
  if (ball.batterRuns === 6) return `SIX! ${batter} sends ${bowler} over the rope.`;
  if (ball.batterRuns === 4) return `FOUR! ${batter} finds the boundary.`;
  if (ball.batterRuns === 0) return `Dot ball. ${bowler} keeps ${batter} quiet.`;
  return `${batter} takes ${ball.batterRuns} off ${bowler}.`;
}