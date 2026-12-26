import State from '../components/State';
import { useAuth } from '../context/auth';
import { useFetch } from '../hooks/useFetch';
import { useLiveMatch } from '../realtime/useLiveMatch';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function Leaderboard() {
  const { user } = useAuth();
  const { balls } = useLiveMatch('demo');
  // Rankings only change when an over ends
  const oversDone = balls.at(-1)?.score.overs.split('.')[0];
  const { data, error, retry } = useFetch('/api/matches/demo/leaderboard', `${user?.id}-${oversDone}`);

  if (!data) return <State loading error={error} onRetry={retry} />;

  return (
    <>
      <h1 className="mb-4 font-display text-2xl font-bold">Leaderboard</h1>

      {data.me && (
        <p className="mb-4 rounded-2xl border border-violet bg-card p-4">
          Your rank: <b>#{data.me.rank}</b> · {data.me.points} points · {data.me.accuracy}% accuracy · best streak {data.me.bestStreak}
        </p>
      )}

      {data.leaderboard.length === 0 ? (
        <State>No scored predictions yet. Be the first!</State>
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