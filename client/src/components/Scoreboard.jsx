const STATUS = {
  connecting: 'Connecting...',
  syncing: 'Syncing missed balls...',
  live: 'Live',
  reconnecting: 'Reconnecting...',
  offline: 'Offline',
};

function rate(runs, balls) {
  return balls > 0 ? ((runs * 6) / balls).toFixed(2) : '-';
}

export default function Scoreboard({ ball, status }) {
  if (!ball) {
    return (
      <p role="status" className="rounded-2xl bg-card p-6 text-muted">
        {STATUS[status]} Waiting for the score... A sleeping server can take about a minute to wake.
      </p>
    );
  }

  const { score } = ball;
  const [overs, extra] = score.overs.split('.').map(Number);
  const bowled = overs * 6 + extra;
  const needed = score.target ? Math.max(score.target - score.runs, 0) : null;

  return (
    <section aria-label="Scoreboard" className="rounded-2xl border border-line bg-card p-6">
      <div className="flex justify-between text-sm text-muted">
        <span>Simulated match · Game {ball.gameNo}, innings {ball.innings}</span>
        <span role="status" className={status === 'live' ? 'text-lime' : 'text-extra'}>
          ● {STATUS[status]}
        </span>
      </div>
      <h2 className="mt-3 font-display text-lg">{score.battingTeam}</h2>
      <p className="font-display text-6xl font-bold">
        {score.runs}/{score.wickets}
        <span className="ml-3 text-xl text-muted">({score.overs})</span>
      </p>
      <p className="mt-2 text-sm text-muted">
        Run rate {rate(score.runs, bowled)}
        {needed !== null && !ball.result && (
          <> · Target {score.target} · Need {needed} from {120 - bowled} balls · Required rate {rate(needed, 120 - bowled)}</>
        )}
      </p>
      {ball.result && <p className="mt-2 font-bold text-lime">{ball.result}</p>}
      {/* Screen readers hear wickets and results, not every ball */}
      <p aria-live="polite" className="sr-only">
        {ball.wicket && `Wicket. ${ball.wicket.player} is out. ${score.runs} for ${score.wickets}.`}
        {ball.result}
      </p>
    </section>
  );
}