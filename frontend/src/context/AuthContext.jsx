import { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../api.js';

const AuthContext = createContext(null);

/** Known roles. Any value outside this set is treated as unauthenticated. */
export const ROLES = ['patient', 'doctor', 'hospital', 'admin'];

/**
 * Normalize an auth response user so `role` is always present and valid.
 * Backend login/register responses for patient/doctor/hospital return
 * toPublicJSON() which omits `role`; only admin includes it. We re-derive
 * role from the endpoint that produced the response.
 */
export function normalizeUser(role, user) {
  if (!role || !ROLES.includes(role)) {
    return { ...user, role: undefined };
  }
  return { ...user, role };
}

/**
 * Map a normalized role to its dashboard route. Returns undefined for
 * invalid/missing roles so callers can fall back to /login.
 */
export function routeForRole(role) {
  if (!role || !ROLES.includes(role)) return undefined;
  return `/dashboard/${role}`;
}

/**
 * Derive a display name from a user object, handling role-specific field names:
 * - patient/doctor: `name`
 * - hospital: `hospitalName` (backend omits top-level `name`)
 * - admin: `name`
 */
export function displayNameForUser(user) {
  if (!user) return 'User';
  return user.name || user.hospitalName || 'User';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  /**
   * Fetch the latest session user from the backend and update state in place.
   * Uses a functional state update so it never reads a stale `user` closure.
   * Preserves patientId, docId, hospitalId, verificationStatus, etc. across reloads.
   */
  const refreshUser = async () => {
    try {
      const { user: fetchedUser } = await authAPI.me();
      setUser((prev) => normalizeUser(fetchedUser.role || prev?.role, fetchedUser));
    } catch (_) {
      // Session expired or invalid — clear state
      setUser(null);
    }
  };

  useEffect(() => {
    let mounted = true;
    authAPI.me()
      .then(({ user }) => { if (mounted) setUser(normalizeUser(user.role, user)); })
      .catch(() => { if (mounted) setUser(null); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  /**
   * Replace the current session user with a normalized one.
   * Called after login/register — fully replaces any previous role's state.
   */
  const setCurrentUser = (role, u) => setUser(normalizeUser(role, u));

  /**
   * Clear the authenticated session (used on logout and before a new login).
   */
  const clearUser = () => setUser(null);

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch (_) {
      // ignore server errors; still clear local state
    }
    clearUser();
    navigate('/login', { replace: true });
  };

  const value = {
    user,
    loading,
    setCurrentUser,
    clearUser,
    refreshUser,
    logout: handleLogout,
    isAuthenticated: !!user && ROLES.includes(user.role),
  };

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
