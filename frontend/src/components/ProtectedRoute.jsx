import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';

/**
 * Role-aware route guard.
 *
 * - If not authenticated: redirect to /login
 * - If authenticated but role not in allowedRoles: redirect to the user's own dashboard
 * - If authenticated but role is missing/invalid: redirect to /login with error
 * - If loading: render null
 * - Otherwise: render children
 */
export function ProtectedRoute({
  children,
  allowedRoles = ['patient', 'doctor', 'hospital', 'admin'],
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return null;
  if (!user) {
    return <Navigate to="/login" replace={true} state={{ from: location }} />;
  }
  if (!user.role || !routeForRole(user.role)) {
    // Role missing or invalid — cannot determine a safe dashboard
    return <Navigate to="/login" replace={true} state={{ from: location, missingRole: true }} />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={routeForRole(user.role)} replace={true} />;
  }
  return children;
}
