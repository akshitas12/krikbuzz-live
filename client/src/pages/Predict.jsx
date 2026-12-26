import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import State from '../components/State';
import { useAuth } from '../context/auth';
import { useLiveMatch } from '../realtime/useLiveMatch';

const BUCKETS = ['0-5', '6-10', '11+'];

export default function Predict() {
  const { user, loading } = useAuth();
  const { balls } = useLiveMatch('demo');
  const [data, setData] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Changes when a new over starts or ends
  const latest = balls.at(-1);
  const overKey = latest && `${latest.gameNo}-${latest.innings}-${latest.over}-${latest.score.overs.split('.')[0]}`;

  const load = useCallback(() => {
    if (!user) return;
    api.get('/api/matches/demo/predictions')
      .then((res) => setData(res.data))
      .catch(() => setMessage('Could not load predictions'));
  }, [user]);

  useEffect(() => {
    load();
  }, [load, overKey]);

  if (loading) return <State loading />;

  if (!user) {
    return (
      <p className="rounded-2xl bg-card p-6">
        <Link to="/login" className="text-lavender underline">Log in</Link> to predict the next over.
      </p>
    );
  }

  if (!data) {
    return <State loading error={message} onRetry={() => { setMessage(''); load(); }} />;
  }

  const { open, predictions } = data;
  const mine = open && predictions.find(
    (p) => p.over === open.over && p.innings === open.innings && p.status === 'pending' && p.gameNo === latest?.gameNo,
  );

  async function choose(bucket) {
    setBusy(true);
    setMessage('');
    try {
      await api.post('/api/matches/demo/predictions', { innings: open.innings, over: open.over, bucket });
      setMessage(`Locked in ${bucket} runs for over ${open.over}`);
    } catch (error) {
      setMessage(error.response?.data?.error?.message ?? 'Could not reach the server');
    }
    setBusy(false);
    load();
  }

  return (
    <>
      <h1 className="mb-4 font-display text-2xl font-bold">Prediction Arena</h1>

      <section className="rounded-2xl bg-card p-5">
        {open ? (
          <>
            <h2 className="font-display font-bold">How many runs in over {open.over}?</h2>
            <p className="text-sm text-muted">
              Innings {open.innings}. Closes when the over starts. Now at {latest?.score.overs} overs.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {BUCKETS.map((bucket) => (
                <button
                  key={bucket}
                  disabled={busy || Boolean(mine)}
                  onClick={() => choose(bucket)}
                  aria-pressed={mine?.bucket === bucket}
                  className={`rounded-lg border p-4 text-lg font-bold disabled:cursor-not-allowed ${
                    mine?.bucket === bucket ? 'border-lime bg-lime text-black' : 'border-line bg-bg disabled:opacity-40'
                  }`}
                >
                  {bucket}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="text-muted">No over is open right now. Wait for the next innings.</p>
        )}
        <p role="status" className="mt-3 text-sm text-lavender">{message}</p>
      </section>

      <Link to="/leaderboard" className="mt-4 block rounded-lg border border-line p-3 text-center">
        View leaderboard
      </Link>

      <h2 className="mt-6 mb-2 font-display font-bold">Your predictions</h2>
      <ul className="divide-y divide-line rounded-2xl bg-card">
        {predictions.length === 0 && <li className="p-4 text-muted">No predictions yet.</li>}
        {predictions.map((p) => (
          <li key={p.id} className="flex justify-between p-3">
            <span>
              Over {p.over} · {p.bucket} runs
              <span className="block text-sm text-muted">Game {p.gameNo}, innings {p.innings}</span>
            </span>
            <span className="text-right">
              {p.status === 'scored' ? <b className={p.points ? 'text-lime' : ''}>+{p.points}</b> : p.status}
              {p.status === 'scored' && <span className="block text-sm text-muted">{p.actualRuns} scored</span>}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}