import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import { useAuth } from '../context/auth';
import { useLiveMatch } from '../realtime/useLiveMatch';

const EMOJI = { fire: '🔥', clap: '👏', love: '❤️', shock: '😮', party: '🎉' };

// Joins two lists of messages without repeats, oldest first
function merge(old, incoming) {
  const byId = new Map([...old, ...incoming].map((m) => [m.id, m]));
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-100);
}

export default function FanZone() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState('loading'); // loading, ready or failed
  const [pulse, setPulse] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onEvent = useCallback((event) => {
    if (event.type === 'chat') setMessages((old) => merge(old, [event.message]));
    if (event.type === 'reactions') setPulse(event.pulse);
  }, []);
  const { status } = useLiveMatch('demo', onEvent);
  const live = status === 'live';

  // Load history at the start, and again after every reconnect
  useEffect(() => {
    api.get('/api/matches/demo/chat')
      .then((res) => {
        setMessages((old) => merge(old, res.data.messages));
        setHistory('ready');
      })
      .catch(() => setHistory('failed'));
    api.get('/api/matches/demo/reactions')
      .then((res) => setPulse(res.data))
      .catch(() => {});
  }, [live]);

  async function send(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api.post('/api/matches/demo/chat', { text });
      setMessages((old) => merge(old, [res.data.message]));
      setText('');
    } catch (err) {
      setError(err.response?.data?.error?.message ?? 'Could not reach the server');
    }
    setBusy(false);
  }

  async function react(type) {
    setError('');
    try {
      const res = await api.post('/api/matches/demo/reactions', { type });
      setPulse(res.data);
    } catch (err) {
      setError(err.response?.data?.error?.message ?? 'Could not reach the server');
    }
  }

  return (
    <>
      <h1 className="mb-4 font-display text-2xl font-bold">Fan Zone</h1>

      <section className="rounded-2xl bg-card p-4">
        <h2 className="font-display font-bold">Fan Pulse</h2>
        <p className="text-sm text-muted">
          Reactions in the last 30 balls: {pulse?.total ?? 0} · Mood: {pulse?.excitement ?? '-'}
          {pulse?.popular && ` · Most popular ${EMOJI[pulse.popular]}`}
          {pulse?.trending && ` · Trending ${EMOJI[pulse.trending]}`}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(EMOJI).map(([type, emoji]) => (
            <button
              key={type}
              disabled={!user}
              onClick={() => react(type)}
              aria-label={`React ${type}`}
              className="rounded-lg border border-line bg-bg px-3 py-2 disabled:opacity-50"
            >
              {emoji} {pulse?.counts[type] ?? 0}
              {pulse?.total > 0 && (
                <span className="ml-1 text-xs text-muted">
                  {Math.round(((pulse.counts[type] ?? 0) * 100) / pulse.total)}%
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      <div className="mt-4 flex h-80 flex-col-reverse overflow-y-auto rounded-2xl bg-card p-3">
        <ul aria-live="polite">
          {messages.length === 0 && (
            <li className="text-muted">
              {history === 'loading' && 'Loading messages...'}
              {history === 'failed' && 'Could not load the chat. It will retry when the connection returns.'}
              {history === 'ready' && 'No messages yet. Say hello!'}
            </li>
          )}
          {messages.map((m) => (
            <li key={m.id} className="mb-3 flex gap-3">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-violet font-bold text-white">
                {m.name[0].toUpperCase()}
              </span>
              <span className="min-w-0">
                <b className={m.userId === user?.id ? 'text-lime' : ''}>{m.name}</b>
                <span className="ml-2 text-xs text-muted">
                  {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="block break-words">{m.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {user ? (
        <form onSubmit={send} className="mt-3 flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={300}
            required
            aria-label="Your message"
            placeholder="Cheer for your team"
            className="min-w-0 flex-1 rounded-lg border border-line bg-card p-3"
          />
          <button disabled={busy} className="rounded-lg bg-violet px-5 font-bold text-white disabled:opacity-50">
            {busy ? '...' : 'Send'}
          </button>
        </form>
      ) : (
        <p className="mt-3">
          <Link to="/login" className="text-lavender underline">Log in</Link> to chat and react.
        </p>
      )}
      <p role="alert" className="mt-2 text-sm text-wicket">{error}</p>
    </>
  );
}