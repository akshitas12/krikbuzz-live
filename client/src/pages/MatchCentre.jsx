import { ballColour, ballLabel, ballText } from '../components/ball';
import Scoreboard from '../components/Scoreboard';
import { useLiveMatch } from '../realtime/useLiveMatch';

export default function MatchCentre() {
  const { balls, status, replayed } = useLiveMatch('demo');

  return (
    <>
      <h1 className="mb-4 font-display text-2xl font-bold">Match Centre</h1>
      <Scoreboard ball={balls.at(-1)} status={status} />

      <h2 className="mt-6 mb-2 font-display font-bold">Last six balls</h2>
      <div className="flex gap-2">
        {balls.slice(-6).map((ball) => (
          <span key={ball.seq} className={`grid size-10 place-items-center rounded-full font-bold ${ballColour(ball)}`}>
            {ballLabel(ball)}
          </span>
        ))}
      </div>

      <h2 className="mt-6 mb-2 font-display font-bold">Ball by ball</h2>
      {replayed > 0 && <p className="mb-2 text-sm text-lavender">Recovered {replayed} missed balls</p>}
      <ol className="divide-y divide-line rounded-2xl bg-card">
        {balls.toReversed().map((ball) => (
          <li key={ball.seq} className="flex items-center gap-3 p-3">
            <span className="w-10 text-muted">{ball.over}.{ball.ball}</span>
            <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${ballColour(ball)}`}>
              {ballLabel(ball)}
            </span>
            <span className="flex-1">
              <span className="block">{ballText(ball)}</span>
              <span className="block text-sm text-muted">{ball.bowler.name} to {ball.striker.name}</span>
            </span>
            <span className="text-right text-sm">
              {ball.score.runs}/{ball.score.wickets}
              <span className="block text-muted">#{ball.seq}</span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}