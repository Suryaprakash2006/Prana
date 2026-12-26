import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Stethoscope, Trash2, ArrowLeft, Building2 } from 'lucide-react';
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Verified Doctors</h2>
          <p className="text-slate-600 mt-1">
            Doctors currently affiliated with your hospital.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/hospital')}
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
        {doctors.map((d) => (
          <div key={d.docId} className="card p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{d.name}</h3>
                  <p className="text-sm text-slate-600">{d.specialization}</p>
                </div>
              </div>
              <button
                onClick={() => handleRevoke(d.docId, d.name)}
                disabled={revoking.has(d.docId)}
                className="btn-danger text-xs py-1.5 px-3"
              >
                {revoking.has(d.docId) ? 'Revoking…' : <><Trash2 className="w-3.5 h-3.5 mr-1.5" /> Revoke</>}
              </button>
            </div>

            <div className="mt-3 space-y-1 text-sm text-slate-600">
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">🆔</span> Doc ID: {d.docId}
              </p>
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">📞</span> {d.phone || 'Not provided'}
              </p>
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">✉️</span> {d.email || 'Not provided'}
              </p>
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">🏥</span> Hospital: affiliated
              </p>
            </div>
          </div>
        ))}

        {doctors.length === 0 && (
          <div className="p-8 text-center text-slate-500">
            <User className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>No verified doctors at this hospital.</p>
          </div>
        )}
      </div>
    </div>
  );
}
