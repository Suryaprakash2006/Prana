import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Building2, MapPin, Mail, Phone, Clock, ArrowLeft } from 'lucide-react';
import { adminAPI } from '../api.js';

const statusColor = {
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  verified: 'bg-prana-50 text-prana-700 border-prana-100',
  rejected: 'bg-red-50 text-red-700 border-red-100'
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
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/admin/hospitals')}
          className="btn-outline text-sm py-1.5 px-3"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to list
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="card">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{hospital.hospitalName}</h2>
            <p className="text-sm text-slate-600">{hospital.ceaRegistrationNumber}</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColor[hospital.verificationStatus] || statusColor.pending}`}>
            {hospital.verificationStatus}
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">Hospital ID</h3>
            <p className="font-mono text-lg font-bold text-prana-700">{hospital.hospitalId}</p>

            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider mt-6">Location</h3>
            <div className="space-y-2">
              <p className="flex items-start gap-2 text-sm text-slate-600">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{hospital.location?.address || 'Not provided'}</span>
              </p>
              <p className="flex items-center gap-2 text-sm text-slate-600">
                <span className="text-slate-400">🏙️</span>
                <span>{hospital.location?.city || 'Not provided'}, {hospital.location?.state || 'Not provided'} {hospital.location?.pincode || ''}</span>
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">Contact</h3>
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-sm text-slate-600">
                <Phone className="w-4 h-4 flex-shrink-0" />
                <span>{hospital.contact?.phone || 'Not provided'}</span>
              </p>
              <p className="flex items-center gap-2 text-sm text-slate-600">
                <Mail className="w-4 h-4 flex-shrink-0" />
                <span>{hospital.contact?.email || 'Not provided'}</span>
              </p>
            </div>

            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider mt-6">Verification</h3>
            <p className="text-sm text-slate-600">
              Status: <span className="font-medium capitalize">{hospital.verificationStatus}</span>
            </p>
            <p className="text-xs text-slate-400">
              Doctors affiliated: {hospital.doctorCount || 0}
            </p>
          </div>
        </div>

        {hospital.verificationStatus === 'pending' && (
          <div className="mt-6 flex gap-3">
            <button
              onClick={() => handleVerify('verified')}
              disabled={saving}
              className="flex-1 btn-primary py-2.5"
            >
              {saving ? 'Approving…' : 'Approve Hospital'}
            </button>
            <button
              onClick={() => handleVerify('rejected')}
              disabled={saving}
              className="flex-1 btn-danger py-2.5"
            >
              {saving ? 'Rejecting…' : 'Reject Hospital'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
