import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, CheckCircle, XCircle, ArrowLeft, KeyRound, Phone, Mail } from 'lucide-react';
import { hospitalAPI } from '../api.js';

const statusColor = {
  pending: 'badge-pending'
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
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">Doctor Verification Requests</h2>
          <p className="page-subtitle">
            Review doctors requesting to join your hospital.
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
        {requests.map((r) => (
          <div key={r.docId} className="card flex flex-col justify-between gap-4 border-l-4 border-l-prana-gold">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-prana-900 text-base break-words">
                    {r.name}
                  </h3>
                  <p className="text-sm font-medium text-prana-700 mt-0.5">{r.specialization}</p>
                  <p className="text-xs text-ink-subtle mt-0.5">{r.studyBackground}</p>
                </div>
                <span className={`${statusColor.pending} shrink-0`}>Pending</span>
              </div>

              <div className="space-y-1.5 text-sm text-ink-muted bg-prana-mint rounded-xl border border-prana-border/70 p-3">
                <p className="flex items-center gap-2 min-w-0">
                  <KeyRound className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                  <span className="truncate">
                    Doc ID: <span className="font-mono tabular-nums text-prana-900 font-medium">{r.docId}</span>
                  </span>
                </p>
                <p className="flex items-center gap-2 min-w-0">
                  <Phone className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                  <span className="font-mono tabular-nums text-xs truncate">{r.phone || 'Not provided'}</span>
                </p>
                <p className="flex items-center gap-2 min-w-0">
                  <Mail className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                  <span className="truncate">{r.email || 'Not provided'}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={() => handleVerify(r.docId, 'verified')}
                disabled={saving.has(r.docId)}
                className="flex-1 btn-primary btn-sm min-h-[40px]"
              >
                {saving.has(r.docId) ? 'Approving…' : <><CheckCircle className="w-4 h-4 shrink-0" /> Approve</>}
              </button>
              <button
                onClick={() => handleVerify(r.docId, 'rejected')}
                disabled={saving.has(r.docId)}
                className="flex-1 btn-danger btn-sm min-h-[40px]"
              >
                {saving.has(r.docId) ? 'Rejecting…' : <><XCircle className="w-4 h-4 shrink-0" /> Reject</>}
              </button>
            </div>
          </div>
        ))}

        {requests.length === 0 && (
          <div className="card md:col-span-2 p-10 text-center text-ink-muted">
            <span className="w-12 h-12 rounded-2xl bg-prana-mint text-prana-400 flex items-center justify-center mx-auto mb-3">
              <UserPlus className="w-6 h-6" />
            </span>
            <p className="text-sm">No pending doctor requests.</p>
          </div>
        )}
      </div>
    </div>
  );
}
