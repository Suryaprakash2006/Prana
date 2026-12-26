import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Search, ArrowLeft, Send, Clock } from 'lucide-react';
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

      <div className="space-y-4">
        {hospitals.map((h) => (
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
                disabled={submitting === h.hospitalId}
                className="btn-primary text-sm py-1.5 px-4"
              >
                {submitting === h.hospitalId ? 'Submitting…' : <><Send className="w-3.5 h-3.5 mr-1.5" /> Apply</>}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Hospital ID: {h.hospitalId} • Verified by PRANA
            </p>
          </div>
        ))}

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
