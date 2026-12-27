import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ballColour, ballLabel, ballText } from '../components/ball';
import Crease from '../components/Crease';
import Scoreboard from '../components/Scoreboard';
import Scorecard from '../components/Scorecard';
import State from '../components/State';
import Summary from '../components/Summary';
import WicketAlerts from '../components/WicketAlerts';
import { useScorecard } from '../hooks/useScorecard';
import { saveScore } from '../offline';
import { useLiveMatch } from '../realtime/useLiveMatch';
import Insights from '../components/Insights';

const VIEWS = [['balls', 'Ball by ball'], ['card', 'Scorecard'], ['summary', 'Summary'], ['insights', 'Insights']];

export default function MatchCentre() {
  const { balls, status, replayed } = useLiveMatch('demo');
  const { innings, error, retry } = useScorecard('demo', balls.at(-1)?.seq);
  const [view, setView] = useState('balls');

  // Keep the newest balls for offline use
  useEffect(() => {
    if (status === 'live') saveScore(balls);
  }, [balls, status]);

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Match Centre</h1>
        <Link to="/ask" className="rounded-lg border border-violet px-4 py-2 text-lavender">Ask AI</Link>
      </div>
      <Scoreboard ball={balls.at(-1)} status={status} />
      <Crease innings={innings?.at(-1)} />
      <WicketAlerts />

      <h2 className="mt-6 mb-2 font-display font-bold">Last six balls</h2>
      <ul className="flex gap-2">
        {balls.slice(-6).map((ball) => (
          <li key={ball.seq} className={`grid size-10 place-items-center rounded-full font-bold ${ballColour(ball)}`}>
            <span aria-hidden="true">{ballLabel(ball)}</span>
            <span className="sr-only">{ballText(ball)}</span>
          </li>
        ))}
      </ul>

      <div role="group" aria-label="Choose a view" className="mt-6 mb-3 flex flex-wrap gap-2">
        {VIEWS.map(([id, name]) => (
          <button
            key={id}
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className={`rounded-lg px-4 py-2 ${view === id ? 'bg-violet text-white' : 'bg-card text-muted'}`}
          >
            {name}
          </button>
        ))}
      </div>

      {view === 'card' && (innings
        ? <Scorecard innings={innings} />
        : <State loading error={error} onRetry={retry} />)}
      {view === 'summary' && <Summary inningsNo={balls.at(-1)?.innings} />}
      {view === 'insights' && <Insights lastSeq={balls.at(-1)?.seq} />}

      {view === 'balls' && (
        <>
          {replayed > 0 && <p role="status" className="mb-2 text-sm text-lavender">Recovered {replayed} missed balls</p>}
          {balls.length === 0 && <State loading={status !== 'reconnecting'}>Waiting for the server...</State>}
          <ol className="divide-y divide-line rounded-2xl bg-card">
            {balls.toReversed().map((ball) => (
              <li key={ball.seq} className="flex items-center gap-3 p-3">
                <span className="w-10 text-muted">{ball.over}.{ball.ball}</span>
                <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${ballColour(ball)}`}>
                  {ballLabel(ball)}
                </span>
                <span className="flex-1">
                  <span className="block">{ballText(ball)}</span>
                  <span className="block text-sm text-muted">{ball.bowler.name} to {ball.striker.name}</span>
                  <span className="block text-sm">{ball.commentary}</span>
                </span>
                <span className="text-right text-sm">
                  {ball.score.runs}/{ball.score.wickets}
                  <span className="block text-muted">#{ball.seq}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}