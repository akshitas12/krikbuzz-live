import { useState } from 'react';
import { Link } from 'react-router';
import { ballColour, ballLabel, ballText } from '../components/ball';
import Crease from '../components/Crease';
import Scoreboard from '../components/Scoreboard';
import Scorecard from '../components/Scorecard';
import Summary from '../components/Summary';
import { useScorecard } from '../hooks/useScorecard';
import { useLiveMatch } from '../realtime/useLiveMatch';

export default function MatchCentre() {
  const { balls, status, replayed } = useLiveMatch('demo');
  const innings = useScorecard('demo', balls.at(-1)?.seq);
  const [tab, setTab] = useState('balls');

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Match Centre</h1>
        <Link to="/ask" className="rounded-lg border border-violet px-4 py-2 text-lavender">Ask AI</Link>
      </div>
      <Scoreboard ball={balls.at(-1)} status={status} />
      <Crease innings={innings.at(-1)} />

      <h2 className="mt-6 mb-2 font-display font-bold">Last six balls</h2>
      <div className="flex gap-2">
        {balls.slice(-6).map((ball) => (
          <span key={ball.seq} className={`grid size-10 place-items-center rounded-full font-bold ${ballColour(ball)}`}>
            {ballLabel(ball)}
          </span>
        ))}
      </div>

      <div role="tablist" className="mt-6 mb-3 flex gap-2">
        {[['balls', 'Ball by ball'], ['card', 'Scorecard'], ['summary', 'Summary']].map(([id, name]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`rounded-lg px-4 py-2 ${tab === id ? 'bg-violet text-white' : 'bg-card text-muted'}`}
          >
            {name}
          </button>
        ))}
      </div>

      {tab === 'card' && <Scorecard innings={innings} />}
      {tab === 'summary' && <Summary inningsNo={balls.at(-1)?.innings} />}

      {tab === 'balls' && (
        <>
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