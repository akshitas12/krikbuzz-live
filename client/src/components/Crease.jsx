// The two batters, the bowler and the current partnership
export default function Crease({ innings }) {
  if (!innings?.striker) return null;

  const batters = [innings.striker, innings.nonStriker].map((name) =>
    innings.batting.find((b) => b.name === name),
  );
  const bowler = innings.bowling.find((b) => b.name === innings.bowler);

  return (
    <section aria-label="At the crease" className="mt-4 rounded-2xl bg-card p-4">
      {batters.map((batter, index) => (
        <p key={batter.name} className="flex justify-between">
          <span>
            {batter.name}
            {index === 0 && <span className="text-lime"> * on strike</span>}
          </span>
          <span>
            <b>{batter.runs}</b> <span className="text-muted">({batter.balls})</span>
          </span>
        </p>
      ))}
      <p className="mt-2 text-sm text-muted">
        Partnership {innings.partnership.runs} ({innings.partnership.balls})
      </p>
      {bowler && (
        <p className="mt-2 flex justify-between border-t border-line pt-2">
          <span>{bowler.name}</span>
          <span className="text-muted">
            {bowler.overs} ov · {bowler.runs} runs · {bowler.wickets} wkt
          </span>
        </p>
      )}
    </section>
  );
}