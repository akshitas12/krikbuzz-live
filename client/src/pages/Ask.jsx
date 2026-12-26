import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import { useAuth } from '../context/auth';

const SUGGESTIONS = [
  'Who is the top scorer?',
  'What happened in the previous over?',
  'What is the current run rate?',
  'Which bowler has taken the most wickets?',
  'Compare Marlin and Harbour',
  'How many runs are required to win?',
];

export default function Ask() {
  const { user } = useAuth();
  const [chat, setChat] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <p className="rounded-2xl bg-card p-6">
        <Link to="/login" className="text-lavender underline">Log in</Link> to ask about the match.
      </p>
    );
  }

  async function ask(question) {
    setBusy(true);
    setText('');
    let answer;
    try {
      const res = await api.post('/api/matches/demo/ask', { question });
      answer = res.data.answer;
    } catch (error) {
      answer = error.response?.data?.error?.message ?? 'Could not reach the server';
    }
    setChat((old) => [...old, { question, answer }]);
    setBusy(false);
  }

  return (
    <>
      <h1 className="font-display text-2xl font-bold">Ask Krikbuzz</h1>
      <p className="mb-4 text-muted">Answers use the saved data of the game being played.</p>

      <div aria-live="polite">
        {chat.map((item, i) => (
          <div key={i} className="mb-4">
            <p className="ml-auto w-fit rounded-2xl bg-violet p-3 text-white">{item.question}</p>
            <p className="mt-2 w-fit rounded-2xl bg-card p-3">{item.answer}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button key={s} disabled={busy} onClick={() => ask(s)} className="rounded-full border border-line px-3 py-1 text-sm disabled:opacity-50">
            {s}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
          maxLength={200}
          aria-label="Your question"
          placeholder="Ask about the match"
          className="min-w-0 flex-1 rounded-lg border border-line bg-card p-3"
        />
        <button disabled={busy} className="rounded-lg bg-violet px-5 font-bold text-white disabled:opacity-50">
          {busy ? '...' : 'Ask'}
        </button>
      </form>
    </>
  );
}