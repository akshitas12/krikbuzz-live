import { useFetch } from './useFetch';

// Loads the scorecard again whenever a new ball arrives
export function useScorecard(matchId, lastSeq) {
  const { data, error, retry } = useFetch(`/api/matches/${matchId}/scorecard`, lastSeq);
  return { innings: data?.innings ?? null, error, retry };
}