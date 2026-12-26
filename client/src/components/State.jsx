// One place for the "loading", "something went wrong" and "nothing here" messages
export default function State({ loading, error, onRetry, children }) {
  if (error) {
    return (
      <div role="alert" className="rounded-2xl bg-card p-5">
        <p className="text-wicket">{error}</p>
        {onRetry && (
          <button onClick={onRetry} className="mt-3 rounded-lg border border-line px-4 py-2">
            Try again
          </button>
        )}
      </div>
    );
  }
  return (
    <p role="status" className="rounded-2xl bg-card p-5 text-muted">
      {loading ? 'Loading...' : children}
    </p>
  );
}