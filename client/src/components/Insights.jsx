import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { ballText } from './ball';

const TEAMS = ['Coastal Comets', 'Summit Strikers'];
const runsOf = (b) => b.batterRuns + b.extraRuns;

// A simple estimate from score, wickets and balls left. Not a trained model.
function chance(b, ballsLeft) {
  const logistic = (x) => 1 / (1 + Math.exp(-x));
  const { runs, wickets, target } = b.score;
  const inHand = 10 - wickets;
  let batting;
  if (b.innings === 2 && target) {
    const need = target - runs;
    if (need <= 0) batting = 1;
    else if (ballsLeft <= 0 || inHand <= 0) batting = 0;
    else {
      const expected = ballsLeft * (8 / 6) * (0.5 + inHand / 20);
      batting = logistic((expected - need) / (3 + ballsLeft * 0.2));
    }
  } else {
    const projected = runs + ballsLeft * (8 / 6) * (0.5 + inHand / 20);
    batting = logistic((projected - 160) / 25);
  }
  // Always report the first team's chance
  return Math.round((b.innings === 1 ? batting : 1 - batting) * 100);
}

function analyse(balls) {
  const overs = [];
  const stands = [];
  const points = [{ p: 50 }];
  let stand;
  let legal = 0;
  let innings;
  for (const b of balls) {
    if (b.innings !== innings) {
      innings = b.innings;
      legal = 0;
      stand = null;
    }
    if (b.isLegal) legal += 1;

    const key = `${b.innings}-${b.over}`;
    if (overs.at(-1)?.key !== key) overs.push({ key, innings: b.innings, runs: 0, wickets: 0 });
    overs.at(-1).runs += runsOf(b);
    if (b.wicket) overs.at(-1).wickets += 1;

    if (!stand) {
      stand = { key: b.seq, innings: b.innings, runs: 0, balls: 0, batters: {} };
      stands.push(stand);
    }
    for (const { name } of [b.striker, b.nonStriker]) stand.batters[name] ??= { runs: 0, balls: 0 };
    const striker = stand.batters[b.striker.name];
    striker.runs += b.batterRuns;
    if (b.extraType !== 'wide') striker.balls += 1;
    stand.runs += runsOf(b);
    if (b.isLegal) stand.balls += 1;
    if (b.wicket) stand = null;

    points.push({ p: chance(b, 120 - legal), ball: b });
  }
  return { overs, stands, points };
}

export default function Insights({ lastSeq }) {
  const [balls, setBalls] = useState([]);
  const [error, setError] = useState(false);
  const [picked, setPicked] = useState(null);
  const latest = useRef(lastSeq);

  useEffect(() => { latest.current = lastSeq; }, [lastSeq]);

  const ready = lastSeq !== undefined;
  useEffect(() => {
    if (!ready) return undefined;
    async function load() {
      try {
        // 600 deliveries is more than one full game
        const since = Math.max(0, latest.current - 600);
        const res = await api.get(`/api/matches/demo/balls?since=${since}`);
        const game = res.data.balls.at(-1)?.gameNo;
        setBalls(res.data.balls.filter((b) => b.gameNo === game));
        setError(false);
      } catch {
        setError(true);
      }
    }
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [ready]);

  if (!balls.length) {
    return <p className="rounded-2xl bg-card p-4 text-muted">{error ? 'Could not load the charts.' : 'Loading charts...'}</p>;
  }

  const { overs, stands, points } = analyse(balls);
  const now = points.at(-1).p;
  const left = (i) => (i / (points.length - 1)) * 100;
  const line = points.map(({ p }, i) => `${left(i) * 3},${100 - p}`).join(' ');
  const at = picked === null ? null : Math.min(picked, points.length - 1);
  const shown = at === null ? null : points[at];

  // Find the ball nearest to the mouse or finger
  function pick(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const share = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    setPicked(Math.round(share * (points.length - 1)));
  }
  const most = Math.max(...overs.map((o) => o.runs), 1);
  const biggest = Math.max(...stands.map((s) => s.runs), 1);
  const card = 'mb-4 rounded-2xl bg-card p-4';

  return (
    <>
      <section className={`${card} relative z-10`}>
        <h3 className="font-display font-bold">Win probability (estimate)</h3>
        <p className="my-2 text-sm">{TEAMS[0]} {now}% · {TEAMS[1]} {100 - now}%</p>
        <div
          className="relative cursor-crosshair touch-pan-y"
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}
        >
          <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="h-36 w-full" role="img" aria-label={`${TEAMS[0]} ${now} percent`}>
            <polygon points={`0,100 ${line} 300,100`} fill="#8b5cf6" opacity="0.35" />
            <polyline points={line} fill="none" stroke="#a3e635" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <line x1="0" x2="300" y1="50" y2="50" stroke="currentColor" opacity="0.3" strokeDasharray="4" />
          </svg>
          {points.map(({ p, ball }, i) => ball?.wicket && (
            <span
              key={ball.seq}
              className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime"
              style={{ left: `${left(i)}%`, top: `${100 - p}%` }}
            />
          ))}
          {shown && (
            <>
              <span className="absolute inset-y-0 w-px bg-lavender" style={{ left: `${left(at)}%` }} />
              <div
                className="pointer-events-none absolute top-full z-10 mt-1 w-56 rounded-xl border border-violet bg-card p-3 text-sm shadow-lg"
                style={{ left: `${left(at)}%`, transform: `translateX(-${left(at)}%)` }}
              >
                <p>{TEAMS[0]} {shown.p}% · {TEAMS[1]} {100 - shown.p}%</p>
                {shown.ball && (
                  <>
                    <p className="mt-2 font-bold">Innings {shown.ball.innings}, over {shown.ball.over}.{shown.ball.ball}</p>
                    <p>{shown.ball.bowler.name} to {shown.ball.striker.name}: {ballText(shown.ball)}</p>
                    <p className="text-muted">{shown.ball.commentary}</p>
                  </>
                )}
              </div>
            </>
          )}
        </div>
        <p className="text-xs text-muted">Shaded area: {TEAMS[0]}&apos;s chance. Dots are wickets. Hover or tap for details.</p>
      </section>

      <section className={card}>
        <h3 className="mb-3 font-display font-bold">Runs per over</h3>
        {[...new Set(overs.map((o) => o.innings))].map((n) => (
          <div key={n} className="mb-3">
            <p className="mb-1 text-sm text-muted">{TEAMS[n - 1]} (● = wicket)</p>
            <div className="flex gap-1 overflow-x-auto">
              {overs.filter((o) => o.innings === n).map((o, i) => (
                <div key={o.key} className="flex w-6 shrink-0 flex-col items-center text-xs">
                  <div className="flex h-32 flex-col items-center justify-end">
                    <span className="text-lime">{'●'.repeat(o.wickets)}</span>
                    <span>{o.runs}</span>
                    <div className="w-4 rounded-t bg-violet" style={{ height: `${(o.runs / most) * 80}px` }} />
                  </div>
                  <span className="text-muted">{i + 1}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className={card}>
        <h3 className="mb-2 font-display font-bold">Partnerships</h3>
        {stands.toReversed().map((s) => (
          <div key={s.key} className="border-t border-line py-2 text-sm">
            <p className="font-bold">{s.runs} ({s.balls}) <span className="font-normal text-muted">{TEAMS[s.innings - 1]}</span></p>
            <p>{Object.entries(s.batters).map(([name, x]) => `${name} ${x.runs} (${x.balls})`).join(' · ')}</p>
            <div className="mt-1 h-1.5 rounded bg-violet" style={{ width: `${(s.runs / biggest) * 100}%` }} />
          </div>
        ))}
      </section>
    </>
  );
}