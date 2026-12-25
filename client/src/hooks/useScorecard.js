import { useEffect, useState } from 'react';
import { api } from '../api';

// Loads the scorecard again whenever a new ball arrives
export function useScorecard(matchId, lastSeq) {
  const [innings, setInnings] = useState([]);

  useEffect(() => {
    let cancelled = false;
    api.get(`/api/matches/${matchId}/scorecard`)
      .then((res) => {
        if (!cancelled) setInnings(res.data.innings);
      })
      .catch(() => {}); // keep the last scorecard; the next ball tries again
    return () => {
      cancelled = true;
    };
  }, [matchId, lastSeq]);

  return innings;
}