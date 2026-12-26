import { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    authAPI.me()
      .then(({ user }) => { if (mounted) setUser(user); })
      .catch(() => { if (mounted) setUser(null); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const setCurrentUser = (u) => setUser(u);

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch (_) {
      // ignore server errors; still clear local state
    }
    setUser(null);
    navigate('/login', { replace: true });
  };

  const value = { user, loading, setCurrentUser, logout: handleLogout, isAuthenticated: !!user };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
