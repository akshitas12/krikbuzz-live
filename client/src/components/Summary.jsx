import { useFetch } from '../hooks/useFetch';
import State from './State';

export default function Summary({ inningsNo }) {
  // Reloads when a new innings begins
  const { data, error, retry } = useFetch('/api/matches/demo/summary', inningsNo);

  if (!data) return <State loading error={error} onRetry={retry} />;
  if (!data.summaries.length) return <State>A summary appears when an innings ends.</State>;

  return data.summaries.map((s) => (
    <section key={s.id} className="mb-3 rounded-2xl bg-card p-4">
      <h3 className="font-display font-bold">
        {s.team} {s.total} <span className="text-sm text-muted">Game {s.gameNo}, innings {s.inningsNo}</span>
      </h3>
      <p className="mt-2">{s.summary}</p>
      <ul className="mt-2 list-disc pl-5 text-sm text-muted">
        {s.highlights.map((line) => <li key={line}>{line}</li>)}
      </ul>
      <p className="mt-2 text-xs text-muted">
        Figures from match data · {s.source === 'ai' ? 'Summary written by AI' : 'Automatic summary'}
      </p>
    </section>
  ));
}