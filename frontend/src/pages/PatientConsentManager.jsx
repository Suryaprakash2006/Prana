import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, UserPlus, Building2, Clock, RefreshCw, XCircle, CheckCircle, ArrowLeft } from 'lucide-react';
import { consentsAPI, auditAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const statusColor = {
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  approved: 'bg-prana-50 text-prana-700 border-prana-100',
  expired: 'bg-red-50 text-red-700 border-red-100',
  revoked: 'bg-slate-50 text-slate-700 border-slate-100'
};

export default function PatientConsentManager() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [consents, setConsents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [granting, setGranting] = useState(false);
  const [revoking, setRevoking] = useState(new Set());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [consentRes, auditRes] = await Promise.all([
        consentsAPI.list(),
        auditAPI.list()
      ]);
      setConsents(consentRes.consents);
      setAuditLogs(auditRes.logs.filter((l) =>
        l.targetType === 'consent' || l.targetType === 'record'
      ));
    } catch (err) {
      setError(err.message || 'Failed to load consents');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleApprove = async (consentId) => {
    setGranting(true);
    try {
      await consentsAPI.approve(consentId);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to approve consent');
    } finally {
      setGranting(false);
    }
  };

  const handleRevoke = async (consentId) => {
    setRevoking((prev) => new Set([...prev, consentId]));
    try {
      await consentsAPI.revoke(consentId);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to revoke consent');
    } finally {
      setRevoking((prev) => {
        const next = new Set(prev);
        next.delete(consentId);
        return next;
      });
    }
  };

  const isExpired = (c) => c.expiresAt && new Date(c.expiresAt) <= new Date();
  const timeRemaining = (c) => {
    if (!c.expiresAt) return null;
    const ms = new Date(c.expiresAt) - new Date();
    if (ms <= 0) return 'Expired';
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    return h > 0 ? h + 'h ' + m + 'm' : m + 'm';
  };

  if (loading) return null;

  const pendingConsents = consents.filter((c) => c.status === 'pending');
  const activeConsents = consents.filter((c) => c.status === 'approved' && !isExpired(c));
  const expiredConsents = consents.filter((c) => c.status === 'expired' || isExpired(c));
  const revokedConsents = consents.filter((c) => c.status === 'revoked');

  const renderPendingItem = (c) => (
    <div key={c._id} className="card p-4 border-l-4 border-l-yellow-500">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-bold text-slate-900">Doctor {c.doctorId}</h4>
          <p className="text-xs text-slate-500">
            Method: {c.method} &bull; Requested {new Date(c.createdAt).toLocaleString()}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-yellow-50 text-yellow-700 border-yellow-100">
          Pending
        </span>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => handleApprove(c._id)}
          disabled={granting}
          className="flex-1 btn-primary text-sm py-2"
        >
          {granting ? 'Approving…' : <><CheckCircle className="w-3.5 h-3.5 mr-1.5" /> Approve (24h)</>}
        </button>
        <button
          onClick={() => handleRevoke(c._id)}
          disabled={granting}
          className="flex-1 btn-outline text-sm py-2"
        >
          <XCircle className="w-3.5 h-3.5 mr-1.5" /> Reject
        </button>
      </div>
    </div>
  );

  const renderActiveItem = (c) => (
    <div key={c._id} className="card p-4 border-l-4 border-l-prana-500">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-bold text-slate-900">{c.doctorId ? 'Doctor ' + c.doctorId : 'Hospital ' + c.hospitalId}</h4>
          <p className="text-xs text-slate-500">
            Method: {c.method} &bull; Scope: {c.scope || 'read'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-prana-50 text-prana-700 border-prana-100">
          Active
        </span>
      </div>
      <div className="space-y-1 text-sm text-slate-600 mb-3">
        <p className="flex items-center gap-1.5">
          <Clock className="w-3 h-3 flex-shrink-0" />
          <span>Expires in: {timeRemaining(c)}</span>
        </p>
        {c.expiresAt && (
          <p className="flex items-center gap-1.5">
            <span className="text-slate-400">Expires at:</span>
            <span>{new Date(c.expiresAt).toLocaleString()}</span>
          </p>
        )}
      </div>
      <button
        onClick={() => handleRevoke(c._id)}
        disabled={revoking.has(c._id)}
        className="btn-danger text-sm py-1.5 px-3 w-full"
      >
        {revoking.has(c._id) ? 'Revoking…' : <><XCircle className="w-3.5 h-3.5 mr-1.5" /> Revoke Access</>}
      </button>
    </div>
  );

  const renderExpiredItem = (c) => (
    <div key={c._id} className="card p-4 border-l-4 border-l-slate-500">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h4 className="font-bold text-slate-900">{c.doctorId ? 'Doctor ' + c.doctorId : 'Hospital ' + c.hospitalId}</h4>
          <p className="text-xs text-slate-500">
            Status: {c.status === 'expired' ? 'Expired' : 'Revoked'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-red-50 text-red-700 border-red-100">
          {c.status}
        </span>
      </div>
      <p className="text-sm text-slate-600">
        Revoked {c.revokedAt ? new Date(c.revokedAt).toLocaleDateString() : 'unknown'}
      </p>
    </div>
  );

  const renderAuditItem = (l) => (
    <div key={l.action + '-' + l.createdAt} className="card p-3 border-l-2 border-l-slate-400">
      <div className="flex items-center justify-between mb-1">
        <span className="font-medium text-slate-900 text-sm">{l.action}</span>
        <span className="text-xs text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
      </div>
      <p className="text-sm text-slate-600 mb-1">
        {l.actorType} {l.actorId} {l.method ? '(via ' + l.method + ')' : ''}
      </p>
      <p className="text-xs text-slate-500">{l.details || ''}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Consent & Access</h2>
          <p className="text-slate-600 mt-1">
            Manage who can access your medical records.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/dashboard/patient')}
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
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="card">
        <h3 className="font-bold text-slate-900 mb-3">Pending Requests</h3>
        <p className="text-sm text-slate-600 mb-3">
          Doctors have requested access to your records. Approve or reject below.
        </p>
        {pendingConsents.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">
            No pending consent requests.
          </p>
        ) : (
          pendingConsents.map(renderPendingItem)
        )}
      </div>

      <div className="card">
        <h3 className="font-bold text-slate-900 mb-3">Active Consents</h3>
        <p className="text-sm text-slate-600 mb-3">
          Doctors/hospitals with active access to your records.
        </p>
        {activeConsents.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">
            No active consents. Use the QR Generator to share access with a doctor.
          </p>
        ) : (
          activeConsents.map(renderActiveItem)
        )}
      </div>

      <div className="card">
        <h3 className="font-bold text-slate-900 mb-3">Expired &amp; Revoked</h3>
        <p className="text-sm text-slate-600 mb-3">
          Consents that are no longer active.
        </p>
        {expiredConsents.length === 0 && revokedConsents.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">
            No expired or revoked consents.
          </p>
        ) : (
          [...expiredConsents, ...revokedConsents].map(renderExpiredItem)
        )}
      </div>

      <div className="card">
        <h3 className="font-bold text-slate-900 mb-3">Access History</h3>
        <p className="text-sm text-slate-600 mb-3">
          Who accessed your records and when.
        </p>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">
            No access events recorded yet.
          </p>
        ) : (
          auditLogs.map(renderAuditItem)
        )}
      </div>
    </div>
  );
}
