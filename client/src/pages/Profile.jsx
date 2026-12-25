import { Navigate } from 'react-router';
import { useAuth } from '../context/auth';

export default function Profile() {
  const { user, loading, signOut } = useAuth();

  if (loading) return <p className="text-muted">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <section className="rounded-2xl bg-card p-6">
      <h1 className="font-display text-2xl font-bold">{user.name}</h1>
      <p className="text-muted">{user.email}</p>
      <p className="mt-2 text-lavender">{user.role === 'ADMIN' ? 'Administrator' : 'Fan'}</p>
      <button onClick={signOut} className="mt-5 rounded-lg border border-line px-4 py-2">
        Log out
      </button>
    </section>
  );
}