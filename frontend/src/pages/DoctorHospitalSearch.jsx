import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ArrowLeft, Send } from 'lucide-react';
import { doctorAPI } from '../api.js';

export default function DoctorHospitalSearch() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(null);

  useEffect(() => {
    doctorAPI.listVerifiedHospitals()
      .then(({ hospitals }) => setHospitals(hospitals))
      .catch((err) => setError(err.message || 'Failed to load hospitals'))
      .finally(() => setLoading(false));
  }, []);

  const handleApply = async (hospitalId, hospitalName) => {
    setSubmitting(hospitalId);
    try {
      await doctorAPI.submitVerificationRequest(hospitalId);
      // Refresh to reflect new state
      window.location.reload();
    } catch (err) {
      setError(err.message || 'Failed to submit request');
      setSubmitting(null);
    }
  };

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">Apply to Hospital</h2>
          <p className="page-subtitle">
            Search PRANA-verified hospitals and submit a verification request.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/doctor')}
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
        {hospitals.map((h) => (
          <div key={h.hospitalId} className="card flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display font-bold text-prana-900 text-base break-words">
                  {h.hospitalName}
                </h3>
                <p className="text-sm font-mono text-ink-muted mt-0.5 break-all">
                  {h.ceaRegistrationNumber}
                </p>
                <p className="text-xs text-ink-subtle mt-1">
                  {h.location?.city}, {h.location?.state}
                </p>
              </div>
              <span className="badge-verified shrink-0">Verified</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-prana-border/70">
              <p className="text-xs text-ink-subtle font-mono tabular-nums truncate">
                Hospital ID: {h.hospitalId}
              </p>
              <button
                onClick={() => handleApply(h.hospitalId, h.hospitalName)}
                disabled={submitting === h.hospitalId}
                className="btn-primary btn-sm min-h-[40px] w-full sm:w-auto px-5 shrink-0"
              >
                {submitting === h.hospitalId ? 'Submitting…' : <><Send className="w-3.5 h-3.5 shrink-0" /> Apply</>}
              </button>
            </div>
          </div>
        ))}

        {hospitals.length === 0 && (
          <div className="card md:col-span-2 p-10 text-center text-ink-muted">
            <span className="w-12 h-12 rounded-2xl bg-prana-mint text-prana-400 flex items-center justify-center mx-auto mb-3">
              <Building2 className="w-6 h-6" />
            </span>
            <p className="text-sm">No PRANA-verified hospitals available.</p>
          </div>
        )}
      </div>
    </div>
  );
}
