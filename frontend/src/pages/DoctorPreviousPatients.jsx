import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, FileText, AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { consentsAPI, recordsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const PatientRecordCard = ({ record }) => {
  return (
    <div className="card p-4 border-l-4 border-l-slate-400 mb-3">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h4 className="font-bold text-slate-900">{record.diagnosis || 'Untitled Record'}</h4>
          <p className="text-xs text-slate-500">
            {record.visitDate
              ? new Date(record.visitDate).toLocaleDateString()
              : new Date(record.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>
      <div className="space-y-1 text-sm text-slate-600">
        {record.problems && (
          <p className="flex items-center gap-1.5">
            <span className="text-slate-400">⚠️</span>
            <span className="whitespace-pre-wrap">{record.problems}</span>
          </p>
        )}
        {record.medications && (
          <p className="flex items-start gap-1.5">
            <span className="text-slate-400">💊</span>
            <span className="whitespace-pre-wrap">{record.medications}</span>
          </p>
        )}
        {record.testsPerformed && (
          <p className="flex items-start gap-1.5">
            <span className="text-slate-400">🧪</span>
            <span className="whitespace-pre-wrap">{record.testsPerformed}</span>
          </p>
        )}
        {record.reportSummary && (
          <p className="flex items-start gap-1.5">
            <span className="text-slate-400">📋</span>
            <span className="whitespace-pre-wrap">{record.reportSummary}</span>
          </p>
        )}
      </div>
    </div>
  );
};

export default function DoctorPreviousPatients() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [consents, setConsents] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [consentRes, recordRes] = await Promise.all([
        consentsAPI.list(),
        recordsAPI.list(),
      ]);
      const allConsents = consentRes?.consents ?? [];
      const allRecords = recordRes?.records ?? [];
      const doctorConsents = allConsents.filter(
        (c) => c.doctorId === user?.docId && c.status === 'approved'
      );
      setConsents(doctorConsents);
      setRecords(allRecords.filter((r) => r.docId === user?.docId));
    } catch (err) {
      setError(err?.message || 'Failed to load patient records');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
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

  const getPatientRecords = (patientId) =>
    records.filter((r) => r.patientId === patientId);

  if (loading) return null;

  const patientMap = new Map();
  consents.forEach((c) => {
    if (!patientMap.has(c.patientId)) {
      patientMap.set(c.patientId, []);
    }
    patientMap.get(c.patientId).push(c);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Previous Patients</h2>
          <p className="text-slate-600 mt-1">
            View and manage records for patients you have consent with.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/dashboard/doctor')}
            className="btn-outline text-sm py-1.5 px-3 inline-flex items-center"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to portal
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-outline text-sm py-1.5 px-3 inline-flex items-center"
          >
            {refreshing ? 'Refreshing…' : <RefreshCw className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-6">
        {Array.from(patientMap.entries()).map(([patientId, patientConsents]) => {
          const active = patientConsents.find((c) => !isExpired(c));
          const expired = patientConsents.find((c) => isExpired(c));
          const patientRecords = getPatientRecords(patientId);
          const isActive = !!active;
          const isExpiredConsent = !!expired && !active;

          return (
            <div key={patientId} className="card p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-bold text-slate-900">Patient {patientId}</h3>
                  <p className="text-xs text-slate-600">
                    {patientRecords.length} record(s) on file
                  </p>
                </div>
                <span
                  className={
                    isActive
                      ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-prana-50 text-prana-700 border-prana-100'
                      : isExpiredConsent
                      ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-red-50 text-red-700 border-red-100'
                      : 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-slate-50 text-slate-700 border-slate-100'
                  }
                >
                  {isActive
                    ? `Active (${timeRemaining(active)})`
                    : isExpiredConsent
                    ? 'Expired'
                    : 'No Consent'}
                </span>
              </div>

              {isActive && (
                <div className="mt-4 p-4 rounded-lg bg-prana-50 border border-prana-100">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-prana-700 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Active Consent</h4>
                      <p className="text-sm text-slate-600 mt-1">
                        You have {timeRemaining(active)} remaining to view and edit records.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 space-y-3">
                    {patientRecords.length > 0 ? (
                      patientRecords.map((r) => (
                        <PatientRecordCard key={r._id} record={r} />
                      ))
                    ) : (
                      <p className="text-sm text-slate-500 text-center py-3">
                        No records yet. Create one below.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {isExpiredConsent && (
                <div className="mt-4 p-4 rounded-lg bg-red-50 border border-red-100">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 text-red-700 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Consent Expired</h4>
                      <p className="text-sm text-slate-600 mt-1">
                        Your 24-hour consent for this patient has expired. You can view your own
                        prior entries but not the full patient history.
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 space-y-3">
                    {patientRecords.filter((r) => r.docId === user?.docId).length > 0 ? (
                      <div>
                        <h5 className="font-bold text-slate-900 text-sm mb-2">
                          Your Prior Entries
                        </h5>
                        {patientRecords
                          .filter((r) => r.docId === user?.docId)
                          .map((r) => (
                            <div
                              key={r._id}
                              className="p-3 bg-white rounded-md border border-slate-200 mb-2"
                            >
                              <h5 className="font-bold text-slate-900 text-sm">
                                {r.diagnosis || 'Untitled Record'}
                              </h5>
                              <p className="text-xs text-slate-600">
                                {r.visitDate
                                  ? new Date(r.visitDate).toLocaleDateString()
                                  : new Date(r.createdAt).toLocaleDateString()}
                              </p>
                              {r.reportSummary && (
                                <p className="text-xs text-slate-600 mt-1 whitespace-pre-wrap">
                                  {r.reportSummary}
                                </p>
                              )}
                            </div>
                          ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 text-center py-3">
                        No prior entries found.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {!isActive && !isExpiredConsent && (
                <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex items-start gap-3">
                    <FileText className="w-4 h-4 text-slate-600 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">Consent Not Given</h4>
                      <p className="text-sm text-slate-600 mt-1">
                        This patient has not granted you access to their records.
                        Use the New Patient tab to request consent.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {patientMap.size === 0 && (
          <div className="p-8 text-center text-slate-500">
            <FileText className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>No patient consents found.</p>
            <p className="text-xs mt-2">
              Use the New Patient tab to request consent from a patient.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
