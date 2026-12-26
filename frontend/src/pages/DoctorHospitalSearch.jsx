import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ArrowLeft, Send, Clock } from 'lucide-react';
import { doctorAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function DoctorHospitalSearch() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(null);
  const [applied, setApplied] = useState(null); // hospitalId of successfully applied hospital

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
      setApplied(hospitalId);
      // Refresh auth state so the doctor dashboard reflects the pending request
      await refreshUser();
      navigate('/dashboard/doctor', { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to submit request');
      setSubmitting(null);
    }
  };

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Apply to Hospital</h2>
          <p className="text-slate-600 mt-1">
            Search PRANA-verified hospitals and submit a verification request.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/doctor')}
          className="btn-outline text-sm py-1.5 px-3"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to portal
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      {applied && (
        <div className="p-3 rounded-lg bg-prana-50 border border-prana-100 text-sm text-prana-700 mb-4">
          Verification request submitted successfully. You will be notified once the hospital reviews your application.
        </div>
      )}

      <div className="space-y-4">
        {hospitals.map((h) => {
          const isSubmitting = submitting === h.hospitalId;
          const isApplied = applied === h.hospitalId;
          return (
            <div key={h.hospitalId} className="card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">{h.hospitalName}</h3>
                  <p className="text-sm text-slate-600">{h.ceaRegistrationNumber}</p>
                  <p className="text-xs text-slate-500">
                    {h.location?.city}, {h.location?.state}
                  </p>
                </div>
                <button
                  onClick={() => handleApply(h.hospitalId, h.hospitalName)}
                  disabled={isSubmitting || isApplied}
                  className="btn-primary text-sm py-1.5 px-4"
                >
                  {isApplied ? (
                    <span className="flex items-center gap-1.5">
                      <span className="text-prana-700 font-medium">Applied</span>
                    </span>
                  ) : isSubmitting ? (
                    'Submitting…'
                  ) : (
                    <><Send className="w-3.5 h-3.5 mr-1.5" /> Apply</>
                  )}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Hospital ID: {h.hospitalId} • Verified by PRANA
              </p>
            </div>
          );
        })}

        {hospitals.length === 0 && (
          <div className="p-8 text-center text-slate-500">
            <Building2 className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>No PRANA-verified hospitals available.</p>
          </div>
        )}
      </div>
    </div>
  );
}
