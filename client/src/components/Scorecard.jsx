function Table({ title, heads, rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{title}</caption>
        <thead className="text-muted">
          <tr>
            {heads.map((head, i) => (
              <th key={head} className={`p-2 font-normal ${i ? 'text-right' : 'text-left'}`}>{head}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map(({ key, cells }) => (
            <tr key={key}>
              {cells.map((cell, i) => (
                <td key={heads[i]} className={`p-2 ${i ? 'text-right' : 'text-left'}`}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Scorecard({ innings }) {
  if (!innings.length) return <p className="text-muted">No scorecard yet.</p>;

  return innings.toReversed().map((inn) => (
    <section key={inn.number} className="mb-4 rounded-2xl bg-card p-3">
      <h3 className="flex justify-between p-2 font-display font-bold">
        <span>{inn.team}</span>
        <span>{inn.runs}/{inn.wickets} ({inn.overs})</span>
      </h3>

      <Table
        title={`${inn.team} batting`}
        heads={['Batter', 'R', 'B', '4s', '6s']}
        rows={inn.batting.map((b) => ({
          key: b.name,
          cells: [
            <>
              {b.name}
              <span className="block text-muted">{b.dismissal ?? 'not out'}</span>
            </>,
            b.runs, b.balls, b.fours, b.sixes,
          ],
        }))}
      />
      <p className="p-2 text-sm">
        Extras {inn.extras.total}{' '}
        <span className="text-muted">
          (wd {inn.extras.wides}, nb {inn.extras.noBalls}, lb {inn.extras.legByes}, b {inn.extras.byes})
        </span>
      </p>
      {inn.yetToBat.length > 0 && (
        <p className="p-2 text-sm text-muted">Yet to bat: {inn.yetToBat.join(', ')}</p>
      )}

      <Table
        title="Bowling"
        heads={['Bowler', 'O', 'M', 'R', 'W', 'Econ']}
        rows={inn.bowling.map((b) => ({
          key: b.name,
          cells: [b.name, b.overs, b.maidens, b.runs, b.wickets, b.economy],
        }))}
      />

      {inn.fallOfWickets.length > 0 && (
        <p className="p-2 text-sm text-muted">
          Fall of wickets: {inn.fallOfWickets.map((f) => `${f.score}/${f.wicket} (${f.player}, ${f.over})`).join(' · ')}
        </p>
      )}
    </section>
  ));
}