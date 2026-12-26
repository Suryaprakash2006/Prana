import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Clock, CheckCircle, XCircle, ArrowRight } from 'lucide-react';
import { adminAPI } from '../api.js';

const statusColor = {
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  verified: 'bg-prana-50 text-prana-700 border-prana-100',
  rejected: 'bg-red-50 text-red-700 border-red-100'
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
        <h2 className="text-2xl font-bold text-slate-900">Hospital Verification</h2>
        <p className="text-slate-600 mt-1">
          Review and approve/reject hospital registration requests.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {hospitals.map((h) => (
          <div key={h.hospitalId} className="card p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-bold text-slate-900">{h.hospitalName}</h3>
                <p className="text-sm text-slate-600">{h.ceaRegistrationNumber}</p>
                <p className="text-xs text-slate-500">
                  {h.location?.city}, {h.location?.state}
                </p>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColor[h.verificationStatus] || statusColor.pending}`}>
                {h.verificationStatus}
              </span>
            </div>

            <div className="space-y-2 text-sm text-slate-600 mb-4">
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">📍</span> {h.location?.address || 'Not provided'}
              </p>
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">📞</span> {h.contact?.phone || 'Not provided'}
              </p>
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">✉️</span> {h.contact?.email || 'Not provided'}
              </p>
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">🆔</span> {h.hospitalId}
              </p>
            </div>

            {h.verificationStatus === 'pending' && (
              <div className="flex gap-2">
                <button
                  onClick={() => handleVerify(h, 'verified')}
                  disabled={saving.has(h.hospitalId)}
                  className="flex-1 btn-primary text-sm py-2"
                >
                  {saving.has(h.hospitalId) ? 'Approving…' : <><CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Approve</>}
                </button>
                <button
                  onClick={() => handleVerify(h, 'rejected')}
                  disabled={saving.has(h.hospitalId)}
                  className="flex-1 btn-danger text-sm py-2"
                >
                  {saving.has(h.hospitalId) ? 'Rejecting…' : <><XCircle className="w-3.5 h-3.5 mr-1.5" /> Reject</>}
                </button>
              </div>
            )}

            {h.verificationStatus !== 'pending' && (
              <button
                onClick={() => navigate(`/admin/hospitals/${h.hospitalId}`)}
                className="w-full btn-outline text-sm py-2"
              >
                View details <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {hospitals.length === 0 && (
        <div className="p-8 text-center text-slate-500">
          <Building2 className="w-10 h-10 mx-auto mb-3 opacity-20" />
          <p>No hospitals found.</p>
        </div>
      )}
    </div>
  );
}
