import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, UserPlus, Building2, RefreshCw, Clock } from 'lucide-react';
import { consentsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function PatientConsents() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [consents, setConsents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [granting, setGranting] = useState(false);

  useEffect(() => {
    loadConsents();
  }, []);

  const loadConsents = async () => {
    setLoading(true);
    try {
      const { consents } = await consentsAPI.list();
      setConsents(consents);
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

  const handleGrant = async (granteeType, granteeId) => {
    setGranting(true);
    try {
      await consentsAPI.grant({ granteeType, granteeId, scope: 'read' });
      await loadConsents();
    } catch (err) {
      setError(err.message || 'Failed to grant consent');
    } finally {
      setGranting(false);
    }
  };

  const handleRevoke = async (id) => {
    try {
      await consentsAPI.revoke(id);
      await loadConsents();
    } catch (err) {
      setError(err.message || 'Failed to revoke consent');
    }
  };

  if (loading) return null;

  const activeConsents = consents.filter((c) => !c.revokedAt);
  const revokedConsents = consents.filter((c) => c.revokedAt);

  const isExpired = (c) => c.expiresAt && new Date(c.expiresAt) < new Date();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Consent & Access Log</h2>
          <p className="text-slate-600 mt-1">
            Grant or revoke doctor/hospital access to your medical records.
          </p>
        </div>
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

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-bold text-slate-900 mb-3">Active Consents</h3>
          {activeConsents.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">
              No active consents. Grant access to a doctor or hospital below.
            </p>
          ) : (
            activeConsents.map((c) => (
              <div key={c._id} className="card p-4 border-l-4 border-l-prana-500">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-bold text-slate-900">{c.granteeType === 'doctor' ? 'Doctor' : 'Hospital'} ID</h4>
                    <p className="font-mono text-sm text-prana-700">{c.granteeId}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${isExpired(c) ? 'bg-red-50 text-red-700 border-red-100' : 'bg-prana-50 text-prana-700 border-prana-100'}`}>
                    {isExpired(c) ? 'Expired' : 'Active'}
                  </span>
                </div>
                <div className="space-y-1 text-sm text-slate-600 mb-3">
                  <p className="flex items-center gap-1.5">
                    <Shield className="w-3 h-3 flex-shrink-0" />
                    <span>Scope: {c.scope}</span>
                  </p>
                  {c.expiresAt && (
                    <p className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 flex-shrink-0" />
                      <span>Expires: {new Date(c.expiresAt).toLocaleDateString()}</span>
                    </p>
                  )}
                </div>
                <button
                  onClick={() => handleRevoke(c._id)}
                  className="btn-danger text-sm py-1.5 px-3 w-full"
                >
                  Revoke Access
                </button>
              </div>
              ))
          )}
        </div>

        <div className="card">
          <h3 className="font-bold text-slate-900 mb-3">Grant Access</h3>
          <p className="text-sm text-slate-600 mb-3">
            Enter a verified doctor or hospital ID to grant them access to your records.
          </p>
          <div className="space-y-3">
            <div>
              <label className="label">Grantee Type</label>
              <select
                id="granteeType"
                className="input"
                defaultValue="doctor"
              >
                <option value="doctor">Doctor</option>
                <option value="hospital">Hospital</option>
              </select>
            </div>
            <div>
              <label className="label">Grantee ID</label>
              <input
                id="granteeId"
                className="input"
                placeholder="e.g. 12345678 or 123456"
                maxLength="8"
              />
            </div>
            <div>
              <label className="label">Expires At (optional)</label>
              <input id="expiresAt" className="input" type="datetime-local" />
            </div>
            <button
              onClick={() => {
                const gt = document.getElementById('granteeType').value;
                const gi = document.getElementById('granteeId').value;
                const ea = document.getElementById('expiresAt').value;
                if (!gi) {
                  setError('Please enter a grantee ID');
                  return;
                }
                handleGrant(gt, gi);
              }}
              disabled={granting}
              className="btn-primary w-full py-2.5"
            >
              {granting ? 'Granting…' : (
                <>
                  <UserPlus className="w-3.5 h-3.5 mr-1.5" /> Grant Access
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Use <strong>Browse Hospitals</strong> from the Doctor portal to find verified
            doctor and hospital IDs.
          </p>
        </div>
      </div>

      {revokedConsents.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-slate-900 mb-3">Revoked Consents</h3>
          {revokedConsents.map((c) => (
            <div key={c._id} className="card p-4 border-l-4 border-l-red-500">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-bold text-slate-900">{c.granteeType} ID</h4>
                  <p className="font-mono text-sm text-red-600">{c.granteeId}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-red-100 bg-red-50 text-red-700">
                  Revoked
                </span>
              </div>
              <p className="text-sm text-slate-600">
                Revoked {c.revokedAt ? new Date(c.revokedAt).toLocaleDateString() : 'unknown'}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
