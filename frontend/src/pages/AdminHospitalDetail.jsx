import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Building2, MapPin, Mail, Phone, ArrowLeft } from 'lucide-react';
import { adminAPI } from '../api.js';

const statusColor = {
  pending: 'badge-pending',
  verified: 'badge-verified',
  rejected: 'badge-danger'
};

export default function AdminHospitalDetail() {
  const { hospitalId } = useParams();
  const navigate = useNavigate();
  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminAPI.getHospital(hospitalId)
      .then(({ hospital }) => setHospital(hospital))
      .catch((err) => {
        setError(err.message || 'Failed to load hospital');
        navigate('/admin/hospitals');
      })
      .finally(() => setLoading(false));
  }, [hospitalId, navigate]);

  if (loading) return null;
  if (!hospital) return null;

  const handleVerify = async (status) => {
    setSaving(true);
    try {
      await adminAPI.verifyHospital(hospitalId, status);
      setHospital((prev) => (prev ? { ...prev, verificationStatus: status } : prev));
    } catch (err) {
      setError(err.message || `Failed to ${status} hospital`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <button
          onClick={() => navigate('/admin/hospitals')}
          className="btn-outline btn-sm min-h-[40px]"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> Back to list
        </button>
      </div>

      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      <div className="card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-5 border-b border-prana-border/80">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-prana-900 break-words">
              {hospital.hospitalName}
            </h2>
            <p className="text-sm font-mono text-ink-muted mt-1 break-all">
              {hospital.ceaRegistrationNumber}
            </p>
          </div>
          <span className={`${statusColor[hospital.verificationStatus] || statusColor.pending} capitalize self-start shrink-0`}>
            {hospital.verificationStatus}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-5">
            <div>
              <h3 className="text-xs font-display font-bold text-prana-800 mb-2">Hospital ID</h3>
              <p className="id-chip text-lg font-bold">{hospital.hospitalId}</p>
            </div>

            <div className="p-4 rounded-2xl bg-prana-mint border border-prana-border space-y-2.5">
              <h3 className="text-xs font-display font-bold text-prana-800">Location</h3>
              <p className="flex items-start gap-2 text-sm text-ink-muted">
                <MapPin className="w-4 h-4 text-prana-600 mt-0.5 shrink-0" />
                <span className="break-words">{hospital.location?.address || 'Not provided'}</span>
              </p>
              <p className="flex items-start gap-2 text-sm text-ink-muted">
                <Building2 className="w-4 h-4 text-prana-600 mt-0.5 shrink-0" />
                <span>
                  {hospital.location?.city || 'Not provided'}, {hospital.location?.state || 'Not provided'}{' '}
                  <span className="font-mono tabular-nums">{hospital.location?.pincode || ''}</span>
                </span>
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-prana-mint border border-prana-border space-y-2.5">
              <h3 className="text-xs font-display font-bold text-prana-800">Contact</h3>
              <p className="flex items-center gap-2 text-sm text-ink-muted">
                <Phone className="w-4 h-4 text-prana-600 shrink-0" />
                <span className="font-mono tabular-nums">{hospital.contact?.phone || 'Not provided'}</span>
              </p>
              <p className="flex items-center gap-2 text-sm text-ink-muted min-w-0">
                <Mail className="w-4 h-4 text-prana-600 shrink-0" />
                <span className="break-all">{hospital.contact?.email || 'Not provided'}</span>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-prana-sage/60 border border-prana-border space-y-1.5">
              <h3 className="text-xs font-display font-bold text-prana-800">Verification</h3>
              <p className="text-sm text-ink-muted">
                Status:{' '}
                <span className="font-display font-semibold text-prana-900 capitalize">
                  {hospital.verificationStatus}
                </span>
              </p>
              <p className="text-xs text-ink-subtle tabular-nums">
                Doctors affiliated: {hospital.doctorCount || 0}
              </p>
            </div>
          </div>
        </div>

        {hospital.verificationStatus === 'pending' && (
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => handleVerify('verified')}
              disabled={saving}
              className="flex-1 btn-primary min-h-[44px]"
            >
              {saving ? 'Approving…' : 'Approve Hospital'}
            </button>
            <button
              onClick={() => handleVerify('rejected')}
              disabled={saving}
              className="flex-1 btn-danger min-h-[44px]"
            >
              {saving ? 'Rejecting…' : 'Reject Hospital'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
