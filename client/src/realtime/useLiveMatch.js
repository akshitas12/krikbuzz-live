import { useEffect, useRef, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;
const WS_URL = API_URL.replace(/^http/, 'ws'); // http -> ws, https -> wss
const SILENCE_LIMIT_MS = 10000;

export function useLiveMatch(matchId, onEvent) {
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('connecting');
  const [replayed, setReplayed] = useState(0);
  const eventHandler = useRef(onEvent);

  useEffect(() => {
    eventHandler.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    let socket = null;
    let lastSeq = null; // null until the first snapshot
    let attempts = 0;
    let retryTimer;
    let silenceTimer;
    let stopped = false;

    function disconnect() {
      clearTimeout(retryTimer);
      clearTimeout(silenceTimer);
      if (!socket) return;
      socket.onmessage = null;
      socket.onclose = null;
      socket.close();
      socket = null;
    }

    function reconnect() {
      disconnect();
      if (stopped) return;
      setStatus('reconnecting');
      // Wait longer after each failure, with some randomness
      const delay = Math.min(1000 * 2 ** attempts, 15000) * (0.5 + Math.random() / 2);
      attempts += 1;
      retryTimer = setTimeout(connect, delay);
    }

    function watchSilence() {
      clearTimeout(silenceTimer);
      silenceTimer = setTimeout(reconnect, SILENCE_LIMIT_MS);
    }

    async function loadSnapshot() {
      const res = await fetch(`${API_URL}/api/matches/${matchId}/state`);
      if (!res.ok) throw new Error('Snapshot failed');
      const data = await res.json();
      if (stopped) return;
      lastSeq = data.lastSeq;
      setBalls(data.recent);
    }

    async function connect() {
      disconnect();
      try {
        if (lastSeq === null) await loadSnapshot();
      } catch {
        reconnect();
        return;
      }
      if (stopped) return;
      disconnect();

      let syncing = true;
      let missed = 0;
      socket = new WebSocket(`${WS_URL}/ws?matchId=${matchId}&since=${lastSeq}`);
      socket.onopen = () => setStatus('syncing');
      socket.onclose = reconnect;
      watchSilence();

      socket.onmessage = (event) => {
        watchSilence();
        const message = JSON.parse(event.data);

        if (message.type === 'sync_complete') {
          syncing = false;
          attempts = 0;
          setStatus('live');
          return;
        }

        if (message.type === 'commentary') {
          const lines = new Map(message.items.map((item) => [item.ballSeq, item.text]));
          setBalls((old) => old.map((b) => (lines.has(b.seq) ? { ...b, commentary: lines.get(b.seq) } : b)));
          return;
        }
        if (message.type !== 'ball') {
          eventHandler.current?.(message); // chat and reactions
          return;
        }
        if (message.seq <= lastSeq) return; // duplicate
        if (message.seq !== lastSeq + 1) {
          reconnect(); // gap: ask again from the last ball we have
          return;
        }

        lastSeq = message.seq;
        setBalls((old) => [...old, message].slice(-36));
        if (syncing) {
          missed += 1;
          setReplayed(missed);
        }
      };
    }

    function goOffline() {
      disconnect();
      setStatus('offline');
    }

    function goOnline() {
      attempts = 0;
      connect();
    }

    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    connect();

    return () => {
      stopped = true;
      disconnect();
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, [matchId]);

  return { balls, status, replayed };
}