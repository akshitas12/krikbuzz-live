import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Summary({ inningsNo }) {
  const [summaries, setSummaries] = useState([]);

  // Reload when a new innings begins
  useEffect(() => {
    api.get('/api/matches/demo/summary')
      .then((res) => setSummaries(res.data.summaries))
      .catch(() => {});
  }, [inningsNo]);

  if (!summaries.length) return <p className="text-muted">A summary appears when an innings ends.</p>;

  return summaries.map((s) => (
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