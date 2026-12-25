import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL;

function label(ball) {
  if (ball.wicket) return 'W';
  if (ball.extraType === 'wide') return 'Wd';
  if (ball.extraType === 'noball') return 'Nb';
  if (ball.extraType) return `${ball.extraRuns}Lb`;
  return String(ball.batterRuns);
}

function colour(ball) {
  if (ball.wicket) return 'bg-[#FF0055] text-black';
  if (ball.extraType === 'wide' || ball.extraType === 'noball') return 'bg-[#FF8A1E] text-black';
  if (ball.batterRuns >= 4) return 'bg-[#C6FF34] text-black';
  return 'bg-[#23252F]';
}

export default function App() {
  const [data, setData] = useState(null);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    let timer;
    let stopped = false;

    async function load() {
      try {
        const res = await fetch(`${API_URL}/api/matches/demo/state`);
        if (!res.ok) throw new Error('Request failed');
        const body = await res.json();
        if (!stopped) {
          setData(body);
          setOnline(true);
        }
      } catch {
        if (!stopped) setOnline(false);
      }
      if (!stopped) timer = setTimeout(load, 2000);
    }

    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  const score = data?.score;

  return (
    <main className="grid min-h-screen place-items-center bg-[#06070A] p-4 text-[#F5F7FF]">
      <div className="w-full max-w-md text-center">
        <h1 className="text-3xl font-bold">
          KRIKBUZZ <span className="text-[#C6FF34]">LIVE</span>
        </h1>
        <p className="mt-1 text-[#AEB6C2]">{online ? 'Simulated match' : 'Offline, retrying...'}</p>

        {score ? (
          <div className="mt-6 rounded-2xl bg-[#101117] p-6">
            <p className="text-[#AEB6C2]">
              {score.battingTeam} · Game {score.gameNo}, innings {score.innings}
            </p>
            <p className="mt-2 text-6xl font-bold">
              {score.runs}/{score.wickets}
            </p>
            <p className="mt-1">
              {score.overs} overs{score.target ? ` · Target ${score.target}` : ''}
            </p>
            {score.result && <p className="mt-2 text-[#C6FF34]">{score.result}</p>}
            <div className="mt-5 flex justify-center gap-2">
              {data.recent.map((ball) => (
                <span
                  key={ball.seq}
                  className={`grid size-10 place-items-center rounded-full font-bold ${colour(ball)}`}
                >
                  {label(ball)}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p className="mt-6">Waiting for the first ball...</p>
        )}
      </div>
    </main>
  );
}