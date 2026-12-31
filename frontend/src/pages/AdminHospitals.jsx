import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, CheckCircle, XCircle, ArrowRight, MapPin, Phone, Mail, KeyRound } from 'lucide-react';
import { adminAPI } from '../api.js';

const statusColor = {
  pending: 'badge-pending',
  verified: 'badge-verified',
  rejected: 'badge-danger'
};

export default function AdminHospitals() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(new Set());

  useEffect(() => {
    adminAPI.listHospitals()
      .then(({ hospitals }) => setHospitals(hospitals))
      .catch((err) => setError(err.message || 'Failed to load hospitals'))
      .finally(() => setLoading(false));
  }, []);

  const handleVerify = async (hospital, status) => {
    setSaving((prev) => new Set([...prev, hospital.hospitalId]));
    try {
      await adminAPI.verifyHospital(hospital.hospitalId, status);
      setHospitals((prev) =>
        prev.map((h) =>
          h.hospitalId === hospital.hospitalId ? { ...h, verificationStatus: status } : h
        )
      );
    } catch (err) {
      setError(err.message || `Failed to ${status} hospital`);
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(hospital.hospitalId);
        return next;
      });
    }
  };

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="page-title">Hospital Verification</h2>
        <p className="page-subtitle">
          Review and approve/reject hospital registration requests.
        </p>
      </div>

      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {hospitals.map((h) => (
          <div
            key={h.hospitalId}
            className="card flex flex-col justify-between gap-4 transition-shadow hover:shadow-card-hover"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-prana-900 text-base break-words">
                    {h.hospitalName}
                  </h3>
                  <p className="text-xs font-mono text-ink-muted mt-0.5 break-all">
                    {h.ceaRegistrationNumber}
                  </p>
                  <p className="text-xs text-ink-subtle mt-0.5">
                    {h.location?.city}, {h.location?.state}
                  </p>
                </div>
                <span className={`${statusColor[h.verificationStatus] || statusColor.pending} capitalize shrink-0`}>
                  {h.verificationStatus}
                </span>
              </div>

              <div className="space-y-1.5 text-sm text-ink-muted bg-prana-mint rounded-xl border border-prana-border/70 p-3">
                <p className="flex items-start gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-prana-600 mt-0.5 shrink-0" />
                  <span className="truncate">{h.location?.address || 'Not provided'}</span>
                </p>
                <p className="flex items-center gap-2 min-w-0">
                  <Phone className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                  <span className="font-mono tabular-nums text-xs truncate">{h.contact?.phone || 'Not provided'}</span>
                </p>
                <p className="flex items-center gap-2 min-w-0">
                  <Mail className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                  <span className="truncate">{h.contact?.email || 'Not provided'}</span>
                </p>
                <p className="flex items-center gap-2 min-w-0">
                  <KeyRound className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                  <span className="font-mono tabular-nums text-xs truncate text-prana-900 font-medium">
                    {h.hospitalId}
                  </span>
                </p>
              </div>
            </div>

            {h.verificationStatus === 'pending' && (
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  onClick={() => handleVerify(h, 'verified')}
                  disabled={saving.has(h.hospitalId)}
                  className="flex-1 btn-primary btn-sm min-h-[40px]"
                >
                  {saving.has(h.hospitalId) ? 'Approving…' : <><CheckCircle className="w-4 h-4 shrink-0" /> Approve</>}
                </button>
                <button
                  onClick={() => handleVerify(h, 'rejected')}
                  disabled={saving.has(h.hospitalId)}
                  className="flex-1 btn-danger btn-sm min-h-[40px]"
                >
                  {saving.has(h.hospitalId) ? 'Rejecting…' : <><XCircle className="w-4 h-4 shrink-0" /> Reject</>}
                </button>
              </div>
            )}

            {h.verificationStatus !== 'pending' && (
              <button
                onClick={() => navigate(`/admin/hospitals/${h.hospitalId}`)}
                className="w-full btn-outline btn-sm min-h-[40px]"
              >
                View details <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
        ))}
      </div>

      {hospitals.length === 0 && (
        <div className="card p-10 text-center text-ink-muted">
          <span className="w-12 h-12 rounded-2xl bg-prana-mint text-prana-400 flex items-center justify-center mx-auto mb-3">
            <Building2 className="w-6 h-6" />
          </span>
          <p className="text-sm">No hospitals found.</p>
        </div>
      )}
    </div>
  );
}
