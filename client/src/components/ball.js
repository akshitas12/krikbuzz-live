export function ballLabel(ball) {
  if (ball.wicket) return 'W';
  if (ball.extraType === 'wide') return 'Wd';
  if (ball.extraType === 'noball') return 'Nb';
  if (ball.extraType) return `${ball.extraRuns}Lb`;
  return String(ball.batterRuns);
}

export function ballColour(ball) {
  if (ball.wicket) return 'bg-wicket text-black';
  if (ball.extraType === 'wide' || ball.extraType === 'noball') return 'bg-extra text-black';
  if (ball.batterRuns >= 4) return 'bg-lime text-black';
  return 'bg-line';
}

export function ballText(ball) {
  if (ball.wicket) return `OUT! ${ball.wicket.player} (${ball.wicket.type})`;
  if (ball.extraType === 'wide') return `Wide, ${ball.extraRuns} run`;
  if (ball.extraType === 'noball') return `No-ball, ${ball.batterRuns + ball.extraRuns} run(s)`;
  if (ball.extraType === 'legbye') return `${ball.extraRuns} leg-bye`;
  if (ball.batterRuns === 0) return 'No run';
  if (ball.batterRuns === 4) return 'FOUR';
  if (ball.batterRuns === 6) return 'SIX';
  return `${ball.batterRuns} run(s)`;
}