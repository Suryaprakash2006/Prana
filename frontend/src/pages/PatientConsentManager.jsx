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
  Shield,
  Search,
  ArrowUpDown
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
      borderClass: 'border-l-rose-500 bg-rose-50/35',
      Icon: HeartPulse
    };
  }
  if (action?.startsWith('record:')) {
    return {
      label: ACTION_LABELS[action] || action,
      category: 'records',
      badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
      borderClass: 'border-l-sky-500',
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
  const [activeSection, setActiveSection] = useState('all'); // all | pending | active | history | audit

  const [logFilter, setLogFilter] = useState('all'); // all | emergency | records | consents
  const [roleFilter, setRoleFilter] = useState('doctor'); // all | patient | doctor | hospital
  const [logQuery, setLogQuery] = useState('');
  const [groupBurstLogs, setGroupBurstLogs] = useState(true);
  const [showAllLogs, setShowAllLogs] = useState(false);

  // Expired & Revoked controls
  const [historyFilter, setHistoryFilter] = useState('all'); // all | revoked | expired
  const [historyQuery, setHistoryQuery] = useState('');
  const [historySort, setHistorySort] = useState('newest'); // newest | oldest
  const [dedupeHistory, setDedupeHistory] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);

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

  const pendingConsents = consents.filter((c) => c.status === 'pending');
  const activeConsents = consents.filter((c) => c.status === 'approved' && !isExpired(c));

  const inactiveConsents = useMemo(() => {
    return consents
      .filter((c) => c.status === 'revoked' || c.status === 'expired' || isExpired(c))
      .map((c) => ({
        ...c,
        effectiveStatus: c.status === 'revoked' ? 'revoked' : 'expired',
        effectiveDate:
          c.status === 'revoked'
            ? c.revokedAt || c.updatedAt || c.createdAt
            : c.expiresAt || c.updatedAt || c.createdAt
      }));
  }, [consents]);

  const revokedCount = inactiveConsents.filter((c) => c.effectiveStatus === 'revoked').length;
  const expiredCount = inactiveConsents.filter((c) => c.effectiveStatus === 'expired').length;

  const filteredInactiveConsents = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    let list = inactiveConsents.filter((c) => {
      if (historyFilter !== 'all' && c.effectiveStatus !== historyFilter) return false;
      if (!q) return true;
      const haystack = `${c.doctorName || ''} ${c.doctorId || ''} ${c.hospitalName || ''} ${c.hospitalId || ''}`.toLowerCase();
      return haystack.includes(q);
    });

    list.sort((a, b) => {
      const ta = new Date(a.effectiveDate || 0).getTime();
      const tb = new Date(b.effectiveDate || 0).getTime();
      return historySort === 'newest' ? tb - ta : ta - tb;
    });

    if (dedupeHistory) {
      const seen = new Set();
      list = list.filter((c) => {
        const key = `${c.doctorId || c.hospitalId || ''}-${c.effectiveStatus}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    return list;
  }, [inactiveConsents, historyFilter, historyQuery, historySort, dedupeHistory]);

  const visibleInactiveConsents = showAllHistory
    ? filteredInactiveConsents
    : filteredInactiveConsents.slice(0, 5);

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((l) => {
      const meta = getActionMeta(l.action);
      if (logFilter !== 'all' && meta.category !== logFilter) return false;
      if (roleFilter !== 'all' && l.actorType !== roleFilter) return false;
      return true;
    });
  }, [auditLogs, logFilter, roleFilter]);

  const displayLogs = useMemo(() => {
    const q = logQuery.trim().toLowerCase();

    const base = filteredLogs.filter((l) => {
      if (!q) return true;
      const meta = getActionMeta(l.action);
      const hay = `${meta.label} ${l.actorLabel || ''} ${l.actorId || ''} ${l.hospitalName || ''} ${l.details || ''}`.toLowerCase();
      return hay.includes(q);
    });

    if (!groupBurstLogs) {
      return base.map((l) => ({ ...l, count: 1 }));
    }

    const grouped = [];
    for (const log of base) {
      const prev = grouped[grouped.length - 1];
      const sameKey =
        prev &&
        prev.action === log.action &&
        prev.actorId === log.actorId &&
        prev.targetId === log.targetId &&
        Math.abs(new Date(prev.createdAt) - new Date(log.createdAt)) <= 60_000;

      if (sameKey) {
        prev.count += 1;
      } else {
        grouped.push({ ...log, count: 1 });
      }
    }
    return grouped;
  }, [filteredLogs, logQuery, groupBurstLogs]);

  const visibleLogs = showAllLogs ? displayLogs : displayLogs.slice(0, 6);

  if (loading) return null;

  const sections = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: `Pending (${pendingConsents.length})` },
    { id: 'active', label: `Active (${activeConsents.length})` },
    { id: 'history', label: `Expired & Revoked (${inactiveConsents.length})` },
    { id: 'audit', label: `Access History (${auditLogs.length})` }
  ];

  const showPending = activeSection === 'all' || activeSection === 'pending';
  const showActive = activeSection === 'all' || activeSection === 'active';
  const showHistory = activeSection === 'all' || activeSection === 'history';
  const showAudit = activeSection === 'all' || activeSection === 'audit';

  const renderPendingItem = (c) => (
    <div
      key={c._id}
      className="rounded-2xl border border-prana-gold/70 border-l-4 border-l-prana-gold bg-prana-gold-soft/45 p-4 min-w-0"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h4 className="font-display font-bold text-prana-900 break-words">
            {formatConsentParty(c)}
          </h4>
          <p className="text-xs text-ink-muted mt-0.5 break-words">
            {c.hospitalName ? `${c.hospitalName} • ` : ''}
            Method: {c.method} &bull; Requested{' '}
            <span className="tabular-nums">{new Date(c.createdAt).toLocaleString()}</span>
          </p>
        </div>
        <span className="badge-pending self-start shrink-0">Pending</span>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <button
          onClick={() => handleApprove(c._id)}
          disabled={granting}
          className="flex-1 btn-primary btn-sm min-h-[42px]"
        >
          {granting ? 'Approving…' : <><CheckCircle className="w-4 h-4 shrink-0" /> Approve (24h)</>}
        </button>
        <button
          onClick={() => handleRevoke(c._id)}
          disabled={granting}
          className="flex-1 btn-outline btn-sm min-h-[42px]"
        >
          <XCircle className="w-4 h-4 shrink-0" /> Reject
        </button>
      </div>
    </div>
  );

  const renderActiveItem = (c) => (
    <div
      key={c._id}
      className="rounded-2xl border border-prana-200 border-l-4 border-l-prana-500 bg-prana-50/55 p-4 min-w-0"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h4 className="font-display font-bold text-prana-900 break-words">
            {formatConsentParty(c)}
          </h4>
          <p className="text-xs text-ink-muted mt-0.5 break-words">
            {c.hospitalName ? `${c.hospitalName} • ` : ''}
            Method: {c.method} &bull; Scope: {c.scope || 'read'}
          </p>
        </div>
        <span className="badge-verified self-start shrink-0">Active</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm text-ink-muted mb-4">
        <p className="flex items-center gap-1.5 font-medium text-prana-800">
          <Clock className="w-3.5 h-3.5 shrink-0 text-prana-600" />
          <span className="tabular-nums">Expires in: {timeRemaining(c)}</span>
        </p>
        {c.expiresAt && (
          <p className="text-xs sm:text-sm flex items-center gap-1.5 flex-wrap">
            <span className="text-ink-subtle">Expires at:</span>
            <span className="font-mono text-xs tabular-nums">
              {new Date(c.expiresAt).toLocaleString()}
            </span>
          </p>
        )}
      </div>
      <button
        onClick={() => handleRevoke(c._id)}
        disabled={revoking.has(c._id)}
        className="btn-danger btn-sm min-h-[40px] w-full sm:w-auto sm:px-5"
      >
        {revoking.has(c._id) ? 'Revoking…' : <><XCircle className="w-3.5 h-3.5 shrink-0" /> Revoke Access</>}
      </button>
    </div>
  );

  const renderInactiveItem = (c) => {
    const isRevoked = c.effectiveStatus === 'revoked';
    const dateText = c.effectiveDate ? new Date(c.effectiveDate).toLocaleDateString() : 'recently';
    return (
      <div
        key={c._id}
        className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-prana-border bg-prana-25 border-l-4 border-l-slate-300 min-w-0"
      >
        <div className="min-w-0 flex-1">
          <div className="text-sm font-display font-semibold text-prana-900 truncate">
            {formatConsentParty(c)}
          </div>
          <div className="text-xs text-ink-muted truncate mt-0.5 tabular-nums">
            {c.hospitalName ? `${c.hospitalName} • ` : ''}
            {isRevoked ? `Revoked ${dateText}` : `Expired ${dateText}`}
          </div>
        </div>
        <span className={isRevoked ? 'badge-danger capitalize shrink-0' : 'badge-neutral capitalize shrink-0'}>
          {c.effectiveStatus}
        </span>
      </div>
    );
  };

  const renderAuditItem = (l) => {
    const meta = getActionMeta(l.action);
    const Icon = meta.Icon;
    const actorDisplay = l.actorLabel || `${l.actorType} ${l.actorId}`;

    return (
      <div
        key={l._id || `${l.action}-${l.createdAt}-${l.actorId}`}
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-l-4 ${meta.borderClass} min-w-0`}
      >
        <div className="min-w-0 space-y-1 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-display font-semibold border ${meta.badgeClass}`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              {meta.label}
            </span>
            {l.count > 1 && (
              <span className="px-2 py-0.5 rounded-full bg-prana-900 text-white text-[11px] font-mono tabular-nums font-semibold">
                ×{l.count}
              </span>
            )}
            {meta.category === 'emergency' && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-display font-semibold bg-rose-100 text-rose-800">
                Alert
              </span>
            )}
            {l.method && (
              <span className="text-[11px] text-ink-subtle">via {l.method}</span>
            )}
          </div>
          <p className="text-xs text-ink-muted truncate">
            <span className="font-semibold text-prana-900">{actorDisplay}</span>
            {l.hospitalName && l.actorType === 'doctor' && (
              <span className="text-ink-muted"> • {l.hospitalName}</span>
            )}
            {l.targetPatientName && l.targetId === user?.patientId && (
              <span className="text-ink-subtle"> • {l.targetPatientName}</span>
            )}
          </p>
        </div>
        <span className="shrink-0 font-mono text-[11px] text-ink-subtle tabular-nums whitespace-nowrap">
          {new Date(l.createdAt).toLocaleString()}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">Consent &amp; Access</h2>
          <p className="page-subtitle">
            Manage who can access your medical records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button
            onClick={() => navigate('/dashboard/patient')}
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

      {/* Section switcher */}
      <div className="flex items-center gap-2 flex-wrap">
        {sections.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveSection(s.id)}
            className={activeSection === s.id ? 'tab-pill-active' : 'tab-pill-idle'}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      {showPending && (
        <div className="card space-y-4">
          <div>
            <h3 className="font-display font-bold text-prana-900 text-lg">Pending Requests</h3>
            <p className="text-sm text-ink-muted mt-0.5">
              Doctors have requested access to your records. Approve or reject below.
            </p>
          </div>
          {pendingConsents.length === 0 ? (
            <p className="text-sm text-ink-subtle text-center py-6 bg-prana-mint rounded-xl border border-dashed border-prana-border">
              No pending consent requests.
            </p>
          ) : (
            <div className="space-y-3">{pendingConsents.map(renderPendingItem)}</div>
          )}
        </div>
      )}

      {showActive && (
        <div className="card space-y-4">
          <div>
            <h3 className="font-display font-bold text-prana-900 text-lg">Active Consents</h3>
            <p className="text-sm text-ink-muted mt-0.5">
              Doctors/hospitals with active access to your records.
            </p>
          </div>
          {activeConsents.length === 0 ? (
            <p className="text-sm text-ink-subtle text-center py-6 bg-prana-mint rounded-xl border border-dashed border-prana-border">
              No active consents. Use the QR Generator to share access with a doctor.
            </p>
          ) : (
            <div className="space-y-3">{activeConsents.map(renderActiveItem)}</div>
          )}
        </div>
      )}

      {showHistory && (
        <div className="card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-prana-900 text-lg">Expired &amp; Revoked</h3>
              <p className="text-sm text-ink-muted mt-0.5">
                Consents that are no longer active.
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all', label: `All (${inactiveConsents.length})` },
                { id: 'revoked', label: `Revoked (${revokedCount})` },
                { id: 'expired', label: `Expired (${expiredCount})` }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setHistoryFilter(tab.id);
                    setShowAllHistory(false);
                  }}
                  className={
                    historyFilter === tab.id
                      ? 'min-h-[36px] px-3 py-1 rounded-full text-xs font-display font-semibold bg-prana-900 text-white'
                      : 'min-h-[36px] px-3 py-1 rounded-full text-xs font-display font-medium bg-prana-mint text-ink-muted border border-prana-border hover:bg-prana-sage'
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {inactiveConsents.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={historyQuery}
                  onChange={(e) => setHistoryQuery(e.target.value)}
                  placeholder="Search doctor, ID, or hospital..."
                  className="input text-sm pl-10"
                />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setHistorySort((s) => (s === 'newest' ? 'oldest' : 'newest'))}
                  className="btn-outline btn-sm min-h-[40px]"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 shrink-0" />
                  {historySort === 'newest' ? 'Newest' : 'Oldest'}
                </button>
                <button
                  type="button"
                  onClick={() => setDedupeHistory((d) => !d)}
                  className={
                    dedupeHistory
                      ? 'min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-display font-semibold bg-prana-50 text-prana-700 border border-prana-300'
                      : 'btn-outline btn-sm min-h-[40px]'
                  }
                >
                  {dedupeHistory ? 'Showing unique' : 'Hide repeats'}
                </button>
              </div>
            </div>
          )}

          {visibleInactiveConsents.length === 0 ? (
            <p className="text-sm text-ink-subtle text-center py-6 bg-prana-mint rounded-xl border border-dashed border-prana-border">
              {inactiveConsents.length === 0
                ? 'No expired or revoked consents.'
                : 'No matching expired or revoked consents.'}
            </p>
          ) : (
            <div className="space-y-2">{visibleInactiveConsents.map(renderInactiveItem)}</div>
          )}

          {filteredInactiveConsents.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllHistory((v) => !v)}
              className="text-xs font-display font-semibold text-prana-700 hover:underline min-h-[36px]"
            >
              {showAllHistory
                ? 'Show less'
                : `Show all (${filteredInactiveConsents.length})`}
            </button>
          )}
        </div>
      )}

      {showAudit && (
        <div className="card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-prana-900 text-lg">Access History</h3>
              <p className="text-sm text-ink-muted mt-0.5">
                Who accessed your records, consents, or emergency summary and when.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex gap-2">
              <select
                className="input text-xs py-2 min-h-[40px]"
                value={logFilter}
                onChange={(e) => {
                  setLogFilter(e.target.value);
                  setShowAllLogs(false);
                }}
              >
                <option value="all">All Activity</option>
                <option value="emergency">Emergency Summary</option>
                <option value="records">Medical Records</option>
                <option value="consents">Consents</option>
              </select>
              <select
                className="input text-xs py-2 min-h-[40px]"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setShowAllLogs(false);
                }}
              >
                <option value="all">All Roles</option>
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="hospital">Hospital</option>
              </select>
            </div>
          </div>

          {filteredLogs.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={logQuery}
                  onChange={(e) => setLogQuery(e.target.value)}
                  placeholder="Search doctor, hospital, or event..."
                  className="input text-sm pl-10"
                />
              </div>
              <button
                type="button"
                onClick={() => setGroupBurstLogs((g) => !g)}
                className={
                  groupBurstLogs
                    ? 'min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-display font-semibold bg-prana-50 text-prana-700 border border-prana-300 self-start sm:self-auto'
                    : 'btn-outline btn-sm min-h-[40px] self-start sm:self-auto'
                }
              >
                {groupBurstLogs ? 'Grouped bursts' : 'Raw events'}
              </button>
            </div>
          )}

          {visibleLogs.length === 0 ? (
            <p className="text-sm text-ink-subtle text-center py-6 bg-prana-mint rounded-xl border border-dashed border-prana-border">
              No access events match the selected filters.
            </p>
          ) : (
            <div className="divide-y divide-prana-border/70 rounded-2xl border border-prana-border bg-white overflow-hidden">
              {visibleLogs.map(renderAuditItem)}
            </div>
          )}

          {displayLogs.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllLogs((v) => !v)}
              className="text-xs font-display font-semibold text-prana-700 hover:underline min-h-[36px]"
            >
              {showAllLogs ? 'Show less' : `Show all (${displayLogs.length})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
