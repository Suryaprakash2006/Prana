import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, Clock, CheckCircle, XCircle, ArrowLeft, Building2 } from 'lucide-react';
import { hospitalAPI } from '../api.js';

const statusColor = {
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-100'
};

export default function HospitalDoctorRequests() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(new Set());

  useEffect(() => {
    hospitalAPI.listDoctorRequests()
      .then(({ requests }) => setRequests(requests))
      .catch((err) => setError(err.message || 'Failed to load doctor requests'))
      .finally(() => setLoading(false));
  }, []);

  const handleVerify = async (docId, status) => {
    setSaving((prev) => new Set([...prev, docId]));
    try {
      await hospitalAPI.verifyDoctor(docId, status);
      setRequests((prev) => prev.filter((r) => r.docId !== docId));
    } catch (err) {
      setError(err.message || `Failed to ${status} doctor`);
    } finally {
      setSaving((prev) => {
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
          <h2 className="text-2xl font-bold text-slate-900">Doctor Verification Requests</h2>
          <p className="text-slate-600 mt-1">
            Review doctors requesting to join your hospital.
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
        {requests.map((r) => (
          <div key={r.docId} className="card p-4">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-bold text-slate-900">{r.name}</h3>
                <p className="text-sm text-slate-600">{r.specialization}</p>
                <p className="text-xs text-slate-500">{r.studyBackground}</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColor.pending}`}>
                Pending
              </span>
            </div>

            <div className="space-y-2 text-sm text-slate-600 mb-4">
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">🆔</span> Doc ID: {r.docId}
              </p>
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">📞</span> {r.phone || 'Not provided'}
              </p>
              <p className="flex items-center gap-1.5">
                <span className="text-slate-400">✉️</span> {r.email || 'Not provided'}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleVerify(r.docId, 'verified')}
                disabled={saving.has(r.docId)}
                className="flex-1 btn-primary text-sm py-2"
              >
                {saving.has(r.docId) ? 'Approving…' : <><CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Approve</>}
              </button>
              <button
                onClick={() => handleVerify(r.docId, 'rejected')}
                disabled={saving.has(r.docId)}
                className="flex-1 btn-danger text-sm py-2"
              >
                {saving.has(r.docId) ? 'Rejecting…' : <><XCircle className="w-3.5 h-3.5 mr-1.5" /> Reject</>}
              </button>
            </div>
          </div>
        ))}

        {requests.length === 0 && (
          <div className="p-8 text-center text-slate-500">
            <UserPlus className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>No pending doctor requests.</p>
          </div>
        )}
      </div>
    </div>
  );
}
