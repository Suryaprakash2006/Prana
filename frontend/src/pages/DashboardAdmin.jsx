import { useAuth } from '../context/AuthContext.jsx';
import { Shield, Users, Mail, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function DashboardAdmin() {
  const { user } = useAuth();

  if (!user) return null;

  const adminId = user.id || '—';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Admin Portal</h2>
        <p className="text-slate-600 mt-1">
          Administrator access (prototype). Verified with 10-digit admin code.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900">Admin ID</h3>
          </div>
          <div className={`font-mono text-xl font-bold text-purple-700 bg-purple-50 rounded-lg p-4 border border-purple-100 inline-block ${!user.id ? 'text-slate-400 border-slate-200' : ''}`}>
            {adminId}
          </div>
          <p className="mt-2 text-xs text-slate-500">Prototype admin session</p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900">Scope</h3>
          </div>
          <p className="text-slate-600 text-sm">
            Manage doctor/hospital verification and system-wide settings (Stage 2).
          </p>
        </div>

        <div className="card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
              <Mail className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900">Email</h3>
          </div>
          <p className="text-slate-600">{user.email || 'Not provided'}</p>
        </div>
      </div>

      <div className="card">
        <h3 className="font-bold text-slate-900 mb-3">Hospital Verification</h3>
        <div className="flex gap-3">
          <Link
            to="/admin/hospitals"
            className="flex-1 btn-primary py-2.5 text-center"
          >
            <Building2 className="w-4 h-4 mr-2" /> Manage Hospitals
          </Link>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Approve or reject pending hospital registrations.
        </p>
      </div>

      <div className="card">
        <h3 className="font-bold text-slate-900 mb-3">Stage 1 assumptions</h3>
        <ul className="list-disc list-inside text-sm text-slate-600 space-y-2">
          <li>Admin code is read from PRANA_ADMIN_CODE env var.</li>
          <li>No admin model — prototype session only.</li>
          <li>All seeded accounts use password password@123.</li>
        </ul>
      </div>
    </div>
  );
}
