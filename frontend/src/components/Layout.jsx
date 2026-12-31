import { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { LogOut, User, Shield, Building2, Stethoscope, Menu, X, Settings, MapPin } from 'lucide-react';
import { useAuth, displayNameForUser } from '../context/AuthContext.jsx';

const roleMeta = {
  patient: { label: 'Patient Portal', icon: Stethoscope, to: '/dashboard/patient' },
  doctor: { label: 'Doctor Portal', icon: Stethoscope, to: '/dashboard/doctor' },
  hospital: { label: 'Hospital Portal', icon: Building2, to: '/dashboard/hospital' },
  admin: { label: 'Admin Portal', icon: Shield, to: '/dashboard/admin' },
};

/**
 * Derive the portal label strictly from the authenticated user's role.
 * Never fall back to "Patient Portal" for doctor/hospital/admin sessions.
 */
export function portalLabelFor(role) {
  const meta = roleMeta[role];
  if (meta) return meta.label;
  // Clear, role-specific fallbacks — never "Patient Portal"
  switch (role) {
    case 'doctor':
      return 'Doctor Portal';
    case 'hospital':
      return 'Hospital Portal';
    case 'admin':
      return 'Admin Portal';
    default:
      return 'Portal';
  }
}

export function PranaMark({ inverted = false, className = 'w-8 h-8' }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl shrink-0 ${
        inverted ? 'bg-white text-prana-600' : 'bg-prana-600 text-white'
      } ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 28 28" className="w-[18px] h-[18px]" fill="none">
        <path
          d="M14 4.5v19M4.5 14h19"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="14" cy="14" r="3.2" fill={inverted ? '#0a8754' : '#f0c95a'} />
      </svg>
    </span>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Prefer the authenticated user's role; otherwise derive from the active route.
  const role = user?.role;
  const meta = roleMeta[role] || {
    label: portalLabelFor(role),
    icon: User,
    to: role ? `/dashboard/${role}` : location.pathname,
  };
  const RoleIcon = meta.icon;
  const canAccessSettings = role === 'patient' || role === 'doctor' || role === 'hospital';

  return (
    <div className="min-h-screen flex flex-col bg-prana-mint overflow-x-hidden">
      {/* Subtle deep-emerald utility bar echoing the reference anchor */}
      <div className="bg-prana-900 text-prana-100 text-[11px] sm:text-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-8 flex items-center justify-between gap-2 min-w-0">
          <span className="truncate font-medium">
            Consent-first health records &amp; verified care network
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 shrink-0 text-prana-200 font-display font-medium">
            <Shield className="w-3.5 h-3.5 text-prana-gold" />
            Protected session
          </span>
        </div>
      </div>

      {/* Main sticky header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-prana-border">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 h-16 min-w-0">
            <Link
              to={meta.to}
              className="flex items-center gap-2.5 min-w-0 shrink-0 focus-outline rounded-lg py-1"
            >
              <PranaMark />
              <div className="flex flex-col leading-none min-w-0">
                <span className="font-display font-extrabold text-lg sm:text-xl tracking-[-0.03em] text-prana-900">
                  PRANA
                </span>
                <span className="text-[10px] font-display font-medium text-prana-600 truncate">
                  {meta.label}
                </span>
              </div>
            </Link>

            {/* Desktop controls */}
            <div className="hidden md:flex items-center gap-2.5 min-w-0">
              <NavLink
                to={meta.to}
                end
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full text-sm font-display font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-prana-50 text-prana-700 border border-prana-200'
                      : 'text-ink-muted hover:bg-prana-50 hover:text-prana-900'
                  }`
                }
              >
                <RoleIcon className="w-4 h-4 shrink-0" />
                {meta.label}
              </NavLink>

              <NavLink
                to="/nearby-hospitals"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full text-sm font-display font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-prana-50 text-prana-700 border border-prana-200'
                      : 'text-ink-muted hover:bg-prana-50 hover:text-prana-900'
                  }`
                }
              >
                <MapPin className="w-4 h-4 shrink-0" />
                Nearby
              </NavLink>

              {canAccessSettings && (
                <NavLink
                  to="/account/settings"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full text-sm font-display font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-prana-50 text-prana-700 border border-prana-200'
                        : 'text-ink-muted hover:bg-prana-50 hover:text-prana-900'
                    }`
                  }
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  Settings
                </NavLink>
              )}

              <div className="h-6 w-px bg-prana-border mx-0.5" aria-hidden="true" />

              <div
                className="flex items-center gap-2 min-w-0 max-w-[230px] px-3 py-1.5 rounded-full border border-prana-border bg-prana-25 text-xs font-medium text-prana-900"
                title={`${displayNameForUser(user)} (${user?.role || ''})`}
              >
                <span className="w-6 h-6 rounded-full bg-prana-100 text-prana-700 flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </span>
                <span className="truncate font-display font-semibold">
                  {displayNameForUser(user)}
                </span>
                <span className="shrink-0 capitalize text-[11px] font-display text-prana-700 bg-prana-100/80 px-2 py-0.5 rounded-full">
                  {user?.role}
                </span>
              </div>

              <button
                onClick={logout}
                className="btn-danger btn-sm min-h-[40px]"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                Sign out
              </button>
            </div>

            {/* Mobile controls: compact toggle so Sign out & role badge never clip */}
            <div className="flex md:hidden items-center gap-2 shrink-0">
              <span className="inline-flex items-center max-w-[120px] truncate px-2.5 py-1 rounded-full bg-prana-50 border border-prana-200 text-[11px] font-display font-semibold text-prana-800 capitalize">
                {user?.role || 'member'}
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-prana-border bg-white text-prana-900 hover:bg-prana-50 focus-outline"
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {menuOpen && (
          <div className="md:hidden border-t border-prana-border bg-white shadow-card">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-prana-mint border border-prana-border min-w-0">
                <span className="w-9 h-9 rounded-full bg-prana-100 text-prana-700 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-display font-bold text-prana-900 truncate">
                    {displayNameForUser(user)}
                  </p>
                  <p className="text-xs text-ink-muted capitalize truncate">
                    {meta.label}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <NavLink
                  to={meta.to}
                  end
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 min-h-[42px] px-3.5 py-2.5 rounded-xl text-sm font-display font-semibold transition-colors ${
                      isActive
                        ? 'bg-prana-50 text-prana-700 border border-prana-200'
                        : 'text-ink-muted hover:bg-prana-50 hover:text-prana-900'
                    }`
                  }
                >
                  <RoleIcon className="w-4 h-4 shrink-0" />
                  {meta.label}
                </NavLink>

                <NavLink
                  to="/nearby-hospitals"
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 min-h-[42px] px-3.5 py-2.5 rounded-xl text-sm font-display font-medium transition-colors ${
                      isActive
                        ? 'bg-prana-50 text-prana-700 border border-prana-200'
                        : 'text-ink-muted hover:bg-prana-50 hover:text-prana-900'
                    }`
                  }
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  Nearby Hospitals
                </NavLink>

                {canAccessSettings && (
                  <NavLink
                    to="/account/settings"
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 min-h-[42px] px-3.5 py-2.5 rounded-xl text-sm font-display font-medium transition-colors ${
                        isActive
                          ? 'bg-prana-50 text-prana-700 border border-prana-200'
                          : 'text-ink-muted hover:bg-prana-50 hover:text-prana-900'
                      }`
                    }
                  >
                    <Settings className="w-4 h-4 shrink-0" />
                    Account Settings
                  </NavLink>
                )}
              </div>

              <div className="pt-2 border-t border-prana-border">
                <button
                  onClick={logout}
                  className="btn-danger w-full min-h-[42px]"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  Sign out
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-grow w-full overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>

      {/* Compact grounded emerald footer */}
      <footer className="bg-prana-600 text-white mt-auto relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-white/[0.06]"
          aria-hidden="true"
        />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-7 relative">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <PranaMark inverted className="w-9 h-9" />
              <div className="min-w-0">
                <p className="font-display font-bold text-base tracking-[-0.02em] leading-tight">
                  PRANA Health Access
                </p>
                <p className="text-xs text-prana-100/90 truncate">
                  Verified patient, doctor, hospital, and admin care portal
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-display font-medium text-prana-50">
              <Link to={meta.to} className="hover:text-white hover:underline underline-offset-4">
                Dashboard
              </Link>
              <Link to="/nearby-hospitals" className="hover:text-white hover:underline underline-offset-4">
                Nearby Hospitals
              </Link>
              {canAccessSettings && (
                <Link to="/account/settings" className="hover:text-white hover:underline underline-offset-4">
                  Account Settings
                </Link>
              )}
              <span className="text-prana-200/80">© {new Date().getFullYear()} PRANA</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
