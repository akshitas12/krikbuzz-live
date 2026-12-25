import { Link } from 'react-router';
import Scoreboard from '../components/Scoreboard';
import { useLiveMatch } from '../realtime/useLiveMatch';

export default function Home() {
  const { balls, status } = useLiveMatch('demo');

  return (
    <>
      <h1 className="font-display text-3xl font-bold">
        KRIKBUZZ <span className="text-lime">LIVE</span>
      </h1>
      <p className="mb-6 text-muted">Every Ball. Every Fan. Every Moment.</p>
      <Scoreboard ball={balls.at(-1)} status={status} />
      <Link to="/match" className="mt-4 block rounded-lg bg-violet p-3 text-center font-bold text-white">
        Open Match Centre
      </Link>
    </>
  );
}