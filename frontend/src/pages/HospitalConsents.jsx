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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Patient Consents</h2>
          <p className="text-slate-600 mt-1">
            Patients who have granted this hospital access to their records.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/hospital')}
          className="btn-outline text-sm py-1.5 px-3"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to portal
        </button>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-outline text-sm py-1.5 px-3"
        >
          {refreshing ? 'Refreshing…' : <RefreshCw className="w-3.5 h-3.5 mr-1.5" />}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {consents.map((c) => {
          const isExpired = c.expiresAt && new Date(c.expiresAt) <= new Date();
          return (
            <div key={c._id} className="card p-4 border-l-4 border-l-prana-500">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-bold text-slate-900">Patient ID</h4>
                  <p className="font-mono text-sm text-prana-700">{c.patientId}</p>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${isExpired ? 'bg-red-50 text-red-700 border-red-100' : 'bg-prana-50 text-prana-700 border-prana-100'}`}>
                  {isExpired ? 'Expired' : 'Active'}
                </span>
              </div>
              <div className="space-y-1 text-sm text-slate-600 mb-3">
                <p className="flex items-center gap-1.5">
                  <Shield className="w-3 h-3 flex-shrink-0" />
                  <span>Scope: {c.scope}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <span className="text-slate-400">Granted:</span>
                  <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                </p>
                {c.revokedAt && (
                  <p className="flex items-center gap-1.5">
                    <span className="text-red-600">Revoked:</span>
                    <span>{new Date(c.revokedAt).toLocaleDateString()}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        )}
        {consents.length === 0 && (
          <div className="p-8 text-center text-slate-500">
            <Building2 className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>No patients have granted consent to this hospital.</p>
          </div>
        )}
      </div>
    </div>
  );
}
