import { useAuth } from '../context/AuthContext.jsx';
import { Shield, Users, Mail, Building2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DashboardAdmin() {
  const { user } = useAuth();

  if (!user) return null;

  const adminId = user.id || '—';

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h2 className="page-title">Admin Portal</h2>
        <p className="page-subtitle">
          Administrator access (prototype). Verified with 10-digit admin code.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <div className="card sm:col-span-2 lg:col-span-1">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-prana-50 border border-prana-200 flex items-center justify-center text-prana-600 shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-display font-bold text-prana-900">Admin ID</h3>
          </div>
          <div
            className={`id-chip text-lg sm:text-xl font-bold ${
              !user.id ? 'text-ink-subtle border-prana-border bg-prana-25' : ''
            }`}
          >
            {adminId}
          </div>
          <p className="mt-2.5 text-xs text-ink-subtle">Prototype admin session</p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-prana-sage border border-prana-border flex items-center justify-center text-prana-700 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-display font-bold text-prana-900">Scope</h3>
          </div>
          <p className="text-ink-muted text-sm leading-relaxed">
            Manage doctor/hospital verification and system-wide settings.
          </p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-prana-sage border border-prana-border flex items-center justify-center text-prana-700 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <h3 className="font-display font-bold text-prana-900">Email</h3>
          </div>
          <p className="text-ink-muted text-sm sm:text-base break-words">
            {user.email || 'Not provided'}
          </p>
        </div>
      </div>

      <div className="card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-prana-50 border border-prana-200 flex items-center justify-center text-prana-600 shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-prana-900">Hospital Verification</h3>
            <p className="text-sm text-ink-muted mt-0.5">
              Approve or reject pending hospital registrations.
            </p>
          </div>
        </div>
        <Link
          to="/admin/hospitals"
          className="btn-primary w-full sm:w-auto px-6 shrink-0"
        >
          <Building2 className="w-4 h-4 shrink-0" /> Manage Hospitals <ArrowRight className="w-4 h-4 shrink-0" />
        </Link>
      </div>
    </div>
  );
}
