import { NavLink, useLocation } from 'react-router-dom';
import { LogOut, User, Shield, Building2, Stethoscope } from 'lucide-react';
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

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  // Prefer the authenticated user's role; otherwise derive from the active route.
  const role = user?.role;
  const meta = roleMeta[role] || {
    label: portalLabelFor(role),
    icon: User,
    to: role ? `/dashboard/${role}` : location.pathname,
  };

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-prana-600 flex items-center justify-center text-white font-bold">
                P
              </div>
              <span className="font-bold text-xl tracking-tight text-slate-900">PRANA</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-4">
                <NavLink
                  to={meta.to}
                  end
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium ${
                      isActive ? 'bg-prana-50 text-prana-700' : 'text-slate-600 hover:bg-slate-100'
                    }`
                  }
                >
                  {meta.label}
                </NavLink>
                <button onClick={logout} className="btn btn-danger text-xs">
                  <LogOut className="w-4 h-4 mr-1.5" /> Sign out
                </button>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 capitalize">
                <User className="w-3.5 h-3.5 mr-1" /> {displayNameForUser(user)} ({user.role})
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
