import { createContext, useContext, useEffect, useState } from 'react';
import { api, readToken, saveToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(readToken()));

  // On page load, ask the server who the saved token belongs to
  useEffect(() => {
    if (!readToken()) return;
    api.get('/api/me')
      .then((res) => setUser(res.data.user))
      .catch((error) => {
        if (error.response?.status === 401) saveToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function signIn(mode, form) {
    const res = await api.post(`/api/auth/${mode}`, form);
    saveToken(res.data.token);
    setUser(res.data.user);
  }

  function signOut() {
    saveToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);