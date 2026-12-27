import { Bot, MessageCircle, Target } from 'lucide-react';
import { Link } from 'react-router';
import Scoreboard from '../components/Scoreboard';
import { useLiveMatch } from '../realtime/useLiveMatch';

const SHORTCUTS = [
  { to: '/predict', label: 'Predict', icon: Target },
  { to: '/fanzone', label: 'Fan chat', icon: MessageCircle },
  { to: '/ask', label: 'Ask AI', icon: Bot },
];

export default function Home() {
  const { balls, status } = useLiveMatch('demo');

  return (
    <>
      <h1 className="font-display text-3xl font-bold md:text-4xl">
        KRIKBUZZ <span className="text-lime">LIVE</span>
      </h1>
      <p className="mb-6 text-muted">Every Ball. Every Fan. Every Moment.</p>

      {/* The invisible link on top makes the whole card clickable */}
      <div className="match-link relative">
        <Scoreboard ball={balls.at(-1)} status={status} />
        <Link to="/match" aria-label="Watch the live match" className="absolute inset-0 rounded-2xl" />
      </div>

      <Link to="/match" className="mt-4 block rounded-lg bg-violet p-3 text-center font-bold text-white">
        Open Match Centre
      </Link>

      <nav aria-label="Shortcuts" className="mt-4 grid grid-cols-3 gap-3">
        {SHORTCUTS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-card p-4 text-sm">
            <Icon size={22} className="text-lime" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}