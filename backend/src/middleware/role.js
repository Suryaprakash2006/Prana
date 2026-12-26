/**
 * Role-based access control middleware for PRANA Stage 2.
 *
 * Reads the authenticated user from req.session.user (set by express-session)
 * and allows the request to proceed only if the user's role is in `allowedRoles`.
 */
export function roleGuard(...allowedRoles) {
  return (req, res, next) => {
    const user = req.session.user;
    if (!user || !user.role) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({ error: `Role '${user.role}' not authorized for this endpoint` });
    }
    next();
  };
}
