import { Mic } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';
import State from '../components/State';
import { useAuth } from '../context/auth';

const SUGGESTIONS = [
  'Who is the top scorer?',
  'What happened in the previous over?',
  'What is the current run rate?',
  'Which bowler has taken the most wickets?',
  'Compare Marlin and Harbour',
  'How many runs are required to win?',
];

// Built into some browsers. The mic button is hidden where it is missing.
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// Some browsers repeat the sentence so far with more words; others send only the new words
function joinPieces(results) {
  let sentence = '';
  for (const result of results) {
    const piece = result[0].transcript.trim();
    if (piece.toLowerCase().startsWith(sentence.toLowerCase())) sentence = piece;
    else sentence = `${sentence} ${piece}`;
  }
  return sentence.trim();
}

export default function Ask() {
  const { user, loading } = useAuth();
  const [chat, setChat] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState('');
  const recognition = useRef(null);
  const spokenQuestion = useRef(false);
  const sending = useRef(false);

  // Stop listening and talking when the fan leaves the page
  useEffect(() => () => {
    recognition.current?.abort();
    window.speechSynthesis?.cancel();
  }, []);

  if (loading) return <State loading />;
  if (!user) {
    return (
      <p className="rounded-2xl bg-card p-6">
        <Link to="/login" className="text-lavender underline">Log in</Link> to ask about the match.
      </p>
    );
  }

  async function ask(question) {
    if (sending.current) return; // one question at a time
    sending.current = true;
    recognition.current?.abort();
    const spoken = spokenQuestion.current;
    spokenQuestion.current = false;
    setBusy(true);
    setText('');
    setNotice('');
    let answer;
    try {
      const res = await api.post('/api/matches/demo/ask', { question });
      answer = res.data.answer;
    } catch (error) {
      answer = error.response?.data?.error?.message ?? 'Could not reach the server';
    }
    setChat((old) => [...old, { question, answer }]);
    setBusy(false);
    sending.current = false;
    // A spoken question gets a spoken answer
    if (spoken && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(answer));
    }
  }

  // The mic only writes into the text box. Nothing is sent until the fan presses Ask.
  function toggleMic() {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    window.speechSynthesis?.cancel();
    const rec = new Recognition();
    rec.lang = 'en-IN';
    rec.continuous = true; // keep listening through short pauses
    rec.interimResults = true; // show words while they are spoken
    const before = text.trim(); // a second tap adds to what is already there

    rec.onresult = (event) => {
      if (recognition.current !== rec) return;
      spokenQuestion.current = true;
      setText(`${before} ${joinPieces(event.results)}`.trim().slice(0, 200));
    };
    rec.onerror = (event) => {
      if (event.error === 'aborted') return;
      setNotice(
        event.error === 'not-allowed'
          ? 'Microphone permission is blocked. Allow it in your browser, or type instead.'
          : 'I could not hear that. Try again, or type your question.',
      );
    };
    rec.onend = () => setListening(false);

    recognition.current = rec;
    setNotice('');
    setListening(true);
    rec.start();
  }

  return (
    <>
      <h1 className="font-display text-2xl font-bold">Ask Krikbuzz</h1>
      <p className="mb-4 text-muted">Type or speak. Answers use the saved data of the game being played.</p>

      <div aria-live="polite">
        {chat.length === 0 && <p className="mb-4 rounded-2xl bg-card p-4 text-muted">Pick a question below, or ask your own.</p>}
        {chat.map((item, i) => (
          <div key={i} className="mb-4">
            <p className="ml-auto w-fit rounded-2xl bg-violet p-3 text-white">{item.question}</p>
            <p className="mt-2 w-fit rounded-2xl bg-card p-3">{item.answer}</p>
          </div>
        ))}
        {busy && <p className="mb-4 text-muted">Checking the match data...</p>}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button key={s} disabled={busy} onClick={() => ask(s)} className="rounded-full border border-line px-3 py-1 text-sm disabled:opacity-50">
            {s}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(text.trim()); }} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
          maxLength={200}
          aria-label="Your question"
          placeholder="Ask about the match"
          className="min-w-0 flex-1 rounded-lg border border-line bg-card p-3"
        />
        {Recognition && (
          <button
            type="button"
            onClick={toggleMic}
            disabled={busy}
            aria-label={listening ? 'Stop listening' : 'Use microphone'}
            aria-pressed={listening}
            className={`rounded-lg border px-4 ${listening ? 'border-lime text-lime' : 'border-line'} disabled:opacity-50`}
          >
            <Mic size={20} aria-hidden="true" />
          </button>
        )}
        <button disabled={busy} className="rounded-lg bg-violet px-5 font-bold text-white disabled:opacity-50">
          {busy ? '...' : 'Ask'}
        </button>
      </form>
      <p role="status" className="mt-2 text-sm text-lavender">{listening ? 'Listening... tap the mic when you finish, then press Ask.' : notice}</p>
    </>
  );
}