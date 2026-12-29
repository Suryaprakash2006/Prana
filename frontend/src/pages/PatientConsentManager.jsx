import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  RefreshCw,
  XCircle,
  CheckCircle,
  ArrowLeft,
  HeartPulse,
  FileText,
  Shield
} from 'lucide-react';
import { consentsAPI, auditAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const ACTION_LABELS = {
  'consent:request': 'Consent Requested',
  'consent:approve': 'Consent Approved',
  'consent:revoke': 'Consent Revoked',
  'consent:grant': 'Consent Granted',
  'record:read': 'Records List Viewed',
  'record:view': 'Record Viewed',
  'record:create': 'Visit Record Created',
  'record:edit': 'Visit Record Updated',
  'emergency:read': 'Emergency Summary Viewed',
  'emergency:update': 'Emergency Summary Updated'
};

function getActionMeta(action) {
  if (action === 'emergency:read' || action === 'emergency:update') {
    return {
      label: ACTION_LABELS[action] || action,
      category: 'emergency',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      borderClass: 'border-l-rose-500 bg-rose-50/30',
      Icon: HeartPulse
    };
  }
  if (action?.startsWith('record:')) {
    return {
      label: ACTION_LABELS[action] || action,
      category: 'records',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
      borderClass: 'border-l-blue-500',
      Icon: FileText
    };
  }
  return {
    label: ACTION_LABELS[action] || action,
    category: 'consents',
    badgeClass: 'bg-prana-50 text-prana-700 border-prana-200',
    borderClass: 'border-l-prana-500',
    Icon: Shield
  };
}

function formatConsentParty(c) {
  if (c.doctorId) {
    return c.doctorName ? `${c.doctorName} (${c.doctorId})` : `Doctor ${c.doctorId}`;
  }
  if (c.hospitalId) {
    return c.hospitalName ? `${c.hospitalName} (${c.hospitalId})` : `Hospital ${c.hospitalId}`;
  }
  return 'Unknown party';
}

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
  const [logFilter, setLogFilter] = useState('all'); // all | emergency | records | consents
  const [roleFilter, setRoleFilter] = useState('doctor'); // all | patient | doctor | hospital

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
      setConsents(consentRes.consents || []);
      setAuditLogs(auditRes.logs || []);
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
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((l) => {
      const meta = getActionMeta(l.action);
      if (logFilter !== 'all' && meta.category !== logFilter) return false;
      if (roleFilter !== 'all' && l.actorType !== roleFilter) return false;
      return true;
    });
  }, [auditLogs, logFilter, roleFilter]);

  if (loading) return null;

  const pendingConsents = consents.filter((c) => c.status === 'pending');
  const activeConsents = consents.filter((c) => c.status === 'approved' && !isExpired(c));
  const expiredConsents = consents.filter((c) => c.status === 'expired' || isExpired(c));
  const revokedConsents = consents.filter((c) => c.status === 'revoked');

  const renderPendingItem = (c) => (
    <div key={c._id} className="card p-4 border-l-4 border-l-yellow-500">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-bold text-slate-900">{formatConsentParty(c)}</h4>
          <p className="text-xs text-slate-500">
            {c.hospitalName ? `${c.hospitalName} • ` : ''}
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
          <h4 className="font-bold text-slate-900">{formatConsentParty(c)}</h4>
          <p className="text-xs text-slate-500">
            {c.hospitalName ? `${c.hospitalName} • ` : ''}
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
          <h4 className="font-bold text-slate-900">{formatConsentParty(c)}</h4>
          <p className="text-xs text-slate-500">
            {c.hospitalName ? `${c.hospitalName} • ` : ''}
            Status: {c.status === 'expired' ? 'Expired' : 'Revoked'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-red-50 text-red-700 border-red-100">
          {c.status}
        </span>
      </div>
      <p className="text-sm text-slate-600">
        {c.status === 'revoked'
          ? `Revoked ${c.revokedAt ? new Date(c.revokedAt).toLocaleDateString() : 'recently'}`
          : `Expired ${c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : 'recently'}`}
      </p>
    </div>
  );

  const renderAuditItem = (l) => {
    const meta = getActionMeta(l.action);
    const Icon = meta.Icon;
    const actorDisplay = l.actorLabel || `${l.actorType} ${l.actorId}`;
    const isEmergency = meta.category === 'emergency';

    return (
      <div
        key={l._id || `${l.action}-${l.createdAt}-${l.actorId}`}
        className={`card p-3.5 border-l-4 ${meta.borderClass} space-y-1.5`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.badgeClass}`}>
              <Icon className="w-3.5 h-3.5" />
              {meta.label}
            </span>
            {isEmergency && (
              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-100 text-rose-800">
                Emergency Alert
              </span>
            )}
            {l.method && (
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs">
                via {l.method}
              </span>
            )}
          </div>
          <span className="text-xs text-slate-400">
            {new Date(l.createdAt).toLocaleString()}
          </span>
        </div>

        <p className="text-sm text-slate-800 font-medium">
          <span className="capitalize text-slate-500 mr-1">{l.actorType}:</span>
          {actorDisplay}
          {l.hospitalName && l.actorType === 'doctor' && (
            <span className="text-xs text-slate-500 ml-2">• {l.hospitalName}</span>
          )}
        </p>

        <p className="text-xs text-slate-500">
          {l.details || ''}
          {l.targetPatientName && l.targetId === user?.patientId
            ? ` (${l.targetPatientName})`
            : ''}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Consent &amp; Access</h2>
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

      <div className="card space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-bold text-slate-900">Access History</h3>
            <p className="text-sm text-slate-600">
              Who accessed your records, consents, or emergency summary and when.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <select
              className="input text-xs py-1.5"
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
            >
              <option value="all">All Activity</option>
              <option value="emergency">Emergency Summary</option>
              <option value="records">Medical Records</option>
              <option value="consents">Consents</option>
            </select>
            <select
              className="input text-xs py-1.5"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
              <option value="hospital">Hospital</option>
            </select>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">
            No access events match the selected filters.
          </p>
        ) : (
          <div className="space-y-2.5">{filteredLogs.map(renderAuditItem)}</div>
        )}
      </div>
    </div>
  );
}
