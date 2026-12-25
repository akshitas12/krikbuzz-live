import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '../context/auth';

const INPUT = 'mt-1 w-full rounded-lg border border-line bg-bg p-3';

export default function Login() {
  const { user, signIn } = useAuth();
  const [mode, setMode] = useState('login');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/profile" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn(mode, Object.fromEntries(new FormData(event.target)));
    } catch (err) {
      setError(err.response?.data?.error?.message ?? 'Could not reach the server');
      setBusy(false);
    }
  }

  const signup = mode === 'signup';

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-sm rounded-2xl bg-card p-6">
      <h1 className="font-display text-2xl font-bold">{signup ? 'Create account' : 'Log in'}</h1>

      {signup && (
        <label className="mt-4 block">
          Name
          <input name="name" required maxLength={40} autoComplete="name" className={INPUT} />
        </label>
      )}
      <label className="mt-4 block">
        Email
        <input name="email" type="email" required autoComplete="email" className={INPUT} />
      </label>
      <label className="mt-4 block">
        Password
        <span className="relative block">
          <input
            name="password"
            type={show ? 'text' : 'password'}
            required
            minLength={signup ? 8 : undefined}
            autoComplete={signup ? 'new-password' : 'current-password'}
            className={INPUT}
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute top-4 right-3 text-muted"
          >
            {show ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </span>
      </label>

      {error && <p role="alert" className="mt-3 text-wicket">{error}</p>}

      <button disabled={busy} className="mt-5 w-full rounded-lg bg-violet p-3 font-bold text-white disabled:opacity-50">
        {busy ? 'Please wait...' : signup ? 'Sign up' : 'Log in'}
      </button>
      <button
        type="button"
        onClick={() => { setMode(signup ? 'login' : 'signup'); setError(''); }}
        className="mt-3 w-full text-lavender"
      >
        {signup ? 'I already have an account' : 'Create a new account'}
      </button>
    </form>
  );
}