// Commentary built only from ball data. Used at once, and whenever AI is unavailable.
// Each result has several wordings, and the ball number picks one.
const pick = (ball, lines) => lines[ball.seq % lines.length];

export function templateLine(ball) {
  const { bowlerName: bowler, strikerName: batter, dismissedName: out, batterRuns: runs } = ball;

  if (ball.wicketType === 'runout') {
    return pick(ball, [
      `Run out! ${out} has to go.`,
      `Mix-up in the middle, and ${out} is run out.`,
      `${out} is short of the crease. Run out!`,
    ]);
  }
  if (ball.wicketType) {
    return pick(ball, [
      `Wicket! ${bowler} gets ${out}, ${ball.wicketType}.`,
      `${bowler} strikes! ${out} is gone, ${ball.wicketType}.`,
      `Big moment: ${out} departs, ${ball.wicketType}, bowled by ${bowler}.`,
    ]);
  }
  if (ball.extraType === 'wide') {
    return pick(ball, [`Wide from ${bowler}.`, `${bowler} strays. Wide called.`, `Too far from the batter: wide.`]);
  }
  if (ball.extraType === 'noball') {
    return pick(ball, [`No-ball from ${bowler}. Free hit next.`, `${bowler} oversteps, so a free hit follows.`]);
  }
  if (ball.extraType) {
    return pick(ball, [
      `${ball.extraRuns} leg-bye as ${bowler} hits the pads.`,
      `Off the pads, ${ball.extraRuns} leg-bye taken.`,
    ]);
  }
  if (runs === 6) {
    return pick(ball, [
      `SIX! ${batter} sends ${bowler} over the rope.`,
      `${batter} goes big. That is six!`,
      `Maximum! ${batter} takes on ${bowler} and wins.`,
      `Huge from ${batter}, six more.`,
    ]);
  }
  if (runs === 4) {
    return pick(ball, [
      `FOUR! ${batter} finds the boundary.`,
      `${batter} beats the field for four.`,
      `Four more to ${batter}, off ${bowler}.`,
      `That races away. Four!`,
    ]);
  }
  if (runs === 0) {
    return pick(ball, [
      `Dot ball. ${bowler} keeps ${batter} quiet.`,
      `No run. Good from ${bowler}.`,
      `${batter} cannot get it away.`,
      `${bowler} wins that one. Dot.`,
    ]);
  }
  return pick(ball, [
    `${batter} takes ${runs} off ${bowler}.`,
    `${runs} to ${batter}, keeping things moving.`,
    `${batter} works ${bowler} for ${runs}.`,
    `They collect ${runs}. ${batter} on strike for that one.`,
  ]);
}