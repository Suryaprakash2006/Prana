import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Shield, Building2, RefreshCw, ArrowLeft } from 'lucide-react';
import { consentsAPI } from '../api.js';

export default function HospitalConsents() {
  const { user } = useAuth();
  const [consents, setConsents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadConsents();
  }, []);

  const loadConsents = async () => {
    setLoading(true);
    try {
      const { consents } = await consentsAPI.list();
      // Filter to consents granted to this hospital
      const hospitalConsents = consents.filter(
        (c) => c.granteeType === 'hospital' && c.granteeId === user.hospitalId
      );
      setConsents(hospitalConsents);
    } catch (err) {
      setError(err.message || 'Failed to load consents');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadConsents();
    setRefreshing(false);
  };

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">Patient Consents</h2>
          <p className="page-subtitle">
            Patients who have granted this hospital access to their records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button
            onClick={() => navigate('/dashboard/hospital')}
            className="btn-outline btn-sm min-h-[40px]"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> Back to portal
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-outline btn-sm min-h-[40px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {consents.map((c) => {
          const isExpired = c.expiresAt && new Date(c.expiresAt) <= new Date();
          return (
            <div
              key={c._id}
              className={`card p-4 sm:p-5 border-l-4 ${
                isExpired ? 'border-l-rose-400' : 'border-l-prana-500'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <h4 className="font-display font-bold text-prana-900 text-sm">Patient ID</h4>
                  <p className="font-mono tabular-nums text-sm font-semibold text-prana-700 break-all">
                    {c.patientId}
                  </p>
                </div>
                <span className={isExpired ? 'badge-danger shrink-0' : 'badge-verified shrink-0'}>
                  {isExpired ? 'Expired' : 'Active'}
                </span>
              </div>
              <div className="space-y-1.5 text-sm text-ink-muted">
                <p className="flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                  <span>Scope: {c.scope}</span>
                </p>
                <p className="flex items-center gap-1.5 tabular-nums">
                  <span className="text-ink-subtle">Granted:</span>
                  <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                </p>
                {c.revokedAt && (
                  <p className="flex items-center gap-1.5 tabular-nums text-rose-700">
                    <span>Revoked:</span>
                    <span>{new Date(c.revokedAt).toLocaleDateString()}</span>
                  </p>
                )}
              </div>
            </div>
          );
        })}
        {consents.length === 0 && (
          <div className="card md:col-span-2 p-10 text-center text-ink-muted">
            <span className="w-12 h-12 rounded-2xl bg-prana-mint text-prana-400 flex items-center justify-center mx-auto mb-3">
              <Building2 className="w-6 h-6" />
            </span>
            <p className="text-sm">No patients have granted consent to this hospital.</p>
          </div>
        )}
      </div>
    </div>
  );
}
