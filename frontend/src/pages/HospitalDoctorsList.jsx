import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Stethoscope, Trash2, ArrowLeft, Building2, KeyRound, Phone, Mail } from 'lucide-react';
import { hospitalAPI } from '../api.js';

export default function HospitalDoctorsList() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revoking, setRevoking] = useState(new Set());

  useEffect(() => {
    hospitalAPI.listDoctors()
      .then(({ doctors }) => setDoctors(doctors))
      .catch((err) => setError(err.message || 'Failed to load doctors'))
      .finally(() => setLoading(false));
  }, []);

  const handleRevoke = async (docId, name) => {
    if (!window.confirm(`Revoke ${name} from this hospital?`)) return;
    setRevoking((prev) => new Set([...prev, docId]));
    try {
      await hospitalAPI.revokeDoctor(docId);
      setDoctors((prev) => prev.filter((d) => d.docId !== docId));
    } catch (err) {
      setError(err.message || 'Failed to revoke doctor');
    } finally {
      setRevoking((prev) => {
        const next = new Set(prev);
        next.delete(docId);
        return next;
      });
    }
  };

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">Verified Doctors</h2>
          <p className="page-subtitle">
            Doctors currently affiliated with your hospital.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/hospital')}
          className="btn-outline btn-sm min-h-[40px] self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> Back to portal
        </button>
      </div>

      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {doctors.map((d) => (
          <div key={d.docId} className="card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-prana-50 border border-prana-200 flex items-center justify-center text-prana-600 shrink-0">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-prana-900 text-base truncate">
                    {d.name}
                  </h3>
                  <p className="text-sm text-prana-700 truncate">{d.specialization}</p>
                </div>
              </div>
              <button
                onClick={() => handleRevoke(d.docId, d.name)}
                disabled={revoking.has(d.docId)}
                className="btn-danger btn-sm min-h-[38px] self-start sm:self-center shrink-0"
              >
                {revoking.has(d.docId) ? 'Revoking…' : <><Trash2 className="w-3.5 h-3.5 shrink-0" /> Revoke</>}
              </button>
            </div>

            <div className="space-y-1.5 text-sm text-ink-muted bg-prana-mint rounded-xl border border-prana-border/70 p-3">
              <p className="flex items-center gap-2 min-w-0">
                <KeyRound className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                <span className="truncate">
                  Doc ID: <span className="font-mono tabular-nums text-prana-900 font-medium">{d.docId}</span>
                </span>
              </p>
              <p className="flex items-center gap-2 min-w-0">
                <Phone className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                <span className="font-mono tabular-nums text-xs truncate">{d.phone || 'Not provided'}</span>
              </p>
              <p className="flex items-center gap-2 min-w-0">
                <Mail className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                <span className="truncate">{d.email || 'Not provided'}</span>
              </p>
              <p className="flex items-center gap-2 min-w-0">
                <Building2 className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                <span className="truncate">Hospital: affiliated</span>
              </p>
            </div>
          </div>
        ))}

        {doctors.length === 0 && (
          <div className="card md:col-span-2 p-10 text-center text-ink-muted">
            <span className="w-12 h-12 rounded-2xl bg-prana-mint text-prana-400 flex items-center justify-center mx-auto mb-3">
              <User className="w-6 h-6" />
            </span>
            <p className="text-sm">No verified doctors at this hospital.</p>
          </div>
        )}
      </div>
    </div>
  );
}
