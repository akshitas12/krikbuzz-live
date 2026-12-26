import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';

// Loads a URL, remembers whether it failed, and reloads when `key` changes
export function useFetch(url, key) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api.get(url)
      .then((res) => {
        if (cancelled) return;
        setData(res.data);
        setError('');
      })
      .catch(() => !cancelled && setError('Could not reach the server'));
    return () => {
      cancelled = true;
    };
  }, [url, key, attempt]);

  const retry = useCallback(() => {
    setError('');
    setAttempt((n) => n + 1);
  }, []);

  return { data, error: data ? '' : error, retry };
}