import { useLiveMatch } from './realtime/useLiveMatch';

const STATUS = {
  connecting: 'Connecting...',
  syncing: 'Syncing missed balls...',
  live: 'Live · simulated match',
  reconnecting: 'Reconnecting...',
  offline: 'Offline',
};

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
  const { balls, status, replayed } = useLiveMatch('demo');
  const latest = balls.at(-1);
  const score = latest?.score;

  return (
    <main className="grid min-h-screen place-items-center bg-[#06070A] p-4 text-[#F5F7FF]">
      <div className="w-full max-w-md text-center">
        <h1 className="text-3xl font-bold">
          KRIKBUZZ <span className="text-[#C6FF34]">LIVE</span>
        </h1>
        <p className="mt-1 text-[#AEB6C2]">{STATUS[status]}</p>

        {score ? (
          <div className="mt-6 rounded-2xl bg-[#101117] p-6">
            <p className="text-[#AEB6C2]">
              {score.battingTeam} · Game {latest.gameNo}, innings {latest.innings}
            </p>
            <p className="mt-2 text-6xl font-bold">
              {score.runs}/{score.wickets}
            </p>
            <p className="mt-1">
              {score.overs} overs{score.target ? ` · Target ${score.target}` : ''}
            </p>
            {latest.result && <p className="mt-2 text-[#C6FF34]">{latest.result}</p>}
            <div className="mt-5 flex justify-center gap-2">
              {balls.map((ball) => (
                <span
                  key={ball.seq}
                  className={`grid size-10 place-items-center rounded-full font-bold ${colour(ball)}`}
                >
                  {label(ball)}
                </span>
              ))}
            </div>
            <p className="mt-4 text-sm text-[#AEB6C2]">
              Last ball #{latest.seq}
              {replayed > 0 && ` · recovered ${replayed} missed balls`}
            </p>
          </div>
        ) : (
          <p className="mt-6">Waiting for the first ball...</p>
        )}
      </div>
    </main>
  );
}