import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/auth';
import { useLiveMatch } from '../realtime/useLiveMatch';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function Leaderboard() {
  const { user } = useAuth();
  const { balls } = useLiveMatch('demo');
  const [data, setData] = useState(null);

  // Rankings only change when an over ends
  const oversDone = balls.at(-1)?.score.overs.split('.')[0];

  useEffect(() => {
    let cancelled = false;
    api.get('/api/matches/demo/leaderboard')
      .then((res) => !cancelled && setData(res.data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, oversDone]);

  if (!data) return <p className="text-muted">Loading leaderboard...</p>;

  return (
    <>
      <h1 className="mb-4 font-display text-2xl font-bold">Leaderboard</h1>

      {data.me && (
        <p className="mb-4 rounded-2xl border border-violet bg-card p-4">
          Your rank: <b>#{data.me.rank}</b> · {data.me.points} points · {data.me.accuracy}% accuracy · best streak {data.me.bestStreak}
        </p>
      )}

      {data.leaderboard.length === 0 ? (
        <p className="rounded-2xl bg-card p-6 text-muted">No scored predictions yet. Be the first!</p>
      ) : (
        <ol className="divide-y divide-line rounded-2xl bg-card">
          {data.leaderboard.map((fan) => (
            <li
              key={fan.userId}
              className={`flex items-center gap-3 p-3 ${fan.userId === user?.id ? 'text-lime' : ''}`}
            >
              <span className="w-8 text-center">{MEDALS[fan.rank - 1] ?? fan.rank}</span>
              <span className="flex-1">
                {fan.name}
                <span className="block text-sm text-muted">
                  {fan.correct} of {fan.total} exact · {fan.accuracy}%
                </span>
              </span>
              <b>{fan.points} pts</b>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}