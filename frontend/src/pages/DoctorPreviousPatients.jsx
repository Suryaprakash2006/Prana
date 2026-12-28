import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, FileText, AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { consentsAPI, recordsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MedicationEditor, MedicationTable } from '../components/MedicationList.jsx';

const PatientRecordCard = ({ record, onResumeDraft, canEdit, isOwnRecord }) => (
  <div className="card p-4 border-l-4 border-l-slate-400 mb-3">
    <div className="flex items-start justify-between mb-2">
      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <h4 className="font-bold text-slate-900">{record.diagnosis || 'Untitled Record'}</h4>
          {record.isDraft && (
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-yellow-50 text-yellow-700 border border-yellow-200">
              Draft
            </span>
          )}
          {!isOwnRecord && (
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              Other Doctor ({record.doctorId || record.docId || 'Unknown'})
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500">
          {record.visitDate ? new Date(record.visitDate).toLocaleDateString() : new Date(record.createdAt).toLocaleDateString()}
        </p>
      </div>
      {canEdit && (
        <button
          type="button"
          onClick={() => onResumeDraft(record)}
          className="btn-outline text-xs py-1 px-2.5"
        >
          {record.isDraft ? 'Resume Draft' : 'Edit Record'}
        </button>
      )}
    </div>
    <div className="space-y-1 text-sm text-slate-600">
      {record.problems && <p className="whitespace-pre-wrap">{record.problems}</p>}
      <MedicationTable medicationList={record.medicationList} legacyText={record.medications} />
      {record.testsPerformed && <p className="whitespace-pre-wrap">{record.testsPerformed}</p>}
      {record.reportSummary && <p className="whitespace-pre-wrap">{record.reportSummary}</p>}
    </div>
  </div>
);

export default function DoctorPreviousPatients() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [consents, setConsents] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [editingDraft, setEditingDraft] = useState(null);
  const [creatingForPatientId, setCreatingForPatientId] = useState(null);
  const [newRecord, setNewRecord] = useState({
    diagnosis: '',
    problems: '',
    medications: '',
    medicationList: [],
    testsPerformed: '',
    reportSummary: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [consentRes, recordRes] = await Promise.all([
        consentsAPI.list(),
        recordsAPI.list()
      ]);
      const doctorConsents = (consentRes.consents || []).filter(
        (c) => c.doctorId === user?.docId
      );
      setConsents(doctorConsents);
      setRecords(recordRes.records || []);
    } catch (err) {
      setError(err.message || 'Failed to load patient records');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const isExpired = (c) =>
    c.status === 'expired' || (c.expiresAt && new Date(c.expiresAt) <= new Date());
  const isRevoked = (c) => c.status === 'revoked' || !!c.revokedAt;

  const isRecordInCurrentConsent = (record, activeConsent) => {
    if (!activeConsent) return false;
    const ownerId = record.doctorId || record.docId;
    if (ownerId !== user?.docId) return false;
    if (record.consentId) return record.consentId === activeConsent._id;
    const grantedAt = activeConsent.updatedAt || activeConsent.createdAt;
    if (!grantedAt) return false;
    return new Date(record.createdAt) >= new Date(grantedAt);
  };

  const cleanMedications = (list) =>
    (list || []).filter((m) => m && m.name && m.name.trim());

  const handleResumeDraft = (record) => {
    setCreatingForPatientId(null);
    setEditingDraft({
      _id: record._id,
      patientId: record.patientId,
      diagnosis: record.diagnosis || '',
      problems: record.problems || '',
      medications: record.medications || '',
      medicationList: Array.isArray(record.medicationList) ? record.medicationList : [],
      testsPerformed: record.testsPerformed || '',
      reportSummary: record.reportSummary || ''
    });
  };

  const handleSaveDraftUpdate = async (isDraft) => {
    if (!editingDraft) return;
    try {
      await recordsAPI.update(editingDraft._id, {
        diagnosis: editingDraft.diagnosis,
        problems: editingDraft.problems,
        medications: editingDraft.medications,
        medicationList: cleanMedications(editingDraft.medicationList),
        testsPerformed: editingDraft.testsPerformed,
        reportSummary: editingDraft.reportSummary,
        isDraft
      });
      setEditingDraft(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update record');
    }
  };

  const handleStartNewRecord = (patientId) => {
    setEditingDraft(null);
    setCreatingForPatientId(patientId);
    setNewRecord({
      diagnosis: '',
      problems: '',
      medications: '',
      medicationList: [],
      testsPerformed: '',
      reportSummary: ''
    });
  };

  const handleCreateRecord = async (isDraft) => {
    if (!creatingForPatientId) return;
    const activeConsent = consents.find(
      (c) => c.patientId === creatingForPatientId && c.status === 'approved' && !isRevoked(c) && !isExpired(c)
    );
    try {
      await recordsAPI.create({
        patientId: creatingForPatientId,
        consentId: activeConsent?._id,
        diagnosis: newRecord.diagnosis,
        problems: newRecord.problems,
        medications: newRecord.medications,
        medicationList: cleanMedications(newRecord.medicationList),
        testsPerformed: newRecord.testsPerformed,
        reportSummary: newRecord.reportSummary,
        reportUploads: [],
        isDraft
      });
      setCreatingForPatientId(null);
      setNewRecord({
        diagnosis: '',
        problems: '',
        medications: '',
        medicationList: [],
        testsPerformed: '',
        reportSummary: ''
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save record');
    }
  };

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
  records.forEach((r) => {
    if (!patientMap.has(r.patientId)) {
      patientMap.set(r.patientId, []);
    }
  });

  const activeConsentPatients = [];
  const expiredConsentPatients = [];
  const revokedOrNoConsentPatients = [];

  Array.from(patientMap.entries()).forEach(([patientId, patientConsents]) => {
    const active = patientConsents.find((c) => c.status === 'approved' && !isRevoked(c) && !isExpired(c));
    const revoked = patientConsents.find((c) => isRevoked(c));
    const expired = patientConsents.find((c) => isExpired(c));
    const patientRecords = getPatientRecords(patientId);

    const category = active ? 'active' : expired ? 'expired' : revoked ? 'revoked' : 'none';
    const entry = { patientId, active, expired, revoked, patientRecords, category };

    if (category === 'active') activeConsentPatients.push(entry);
    else if (category === 'expired') expiredConsentPatients.push(entry);
    else revokedOrNoConsentPatients.push(entry);
  });

  const renderPatientCard = ({ patientId, active, patientRecords, category }) => {
    const isActive = category === 'active';
    const isExpiredConsent = category === 'expired';
    const isRevokedConsent = category === 'revoked';

    return (
      <div key={patientId} className="card p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="font-bold text-slate-900">Patient {patientId}</h3>
            <p className="text-xs text-slate-600">
              {patientRecords.length} record(s) on file
            </p>
          </div>
          <span className={isActive
            ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-prana-50 text-prana-700 border-prana-100'
            : isExpiredConsent
              ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-yellow-50 text-yellow-700 border-yellow-200'
              : isRevokedConsent
                ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-red-50 text-red-700 border-red-100'
                : 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-slate-50 text-slate-700 border-slate-100'}>
            {isActive
              ? `Active (${timeRemaining(active)})`
              : isExpiredConsent
                ? 'Expired (24h elapsed)'
                : isRevokedConsent
                  ? 'Revoked'
                  : 'No Consent'}
          </span>
        </div>

        {isActive && (
          <div className="mt-4 p-4 rounded-lg bg-prana-50 border border-prana-100">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-prana-700 mt-0.5" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Active Consent</h4>
                  <p className="text-sm text-slate-600 mt-1">
                    You have {timeRemaining(active)} remaining. Only records from the current consent can be edited.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleStartNewRecord(patientId)}
                className="btn-primary text-xs py-1.5 px-3"
              >
                {patientRecords.length === 0 ? 'Enter Record' : 'New Visit Record'}
              </button>
            </div>
            {patientRecords.length > 0 ? (
              patientRecords.map((r) => {
                const ownerId = r.doctorId || r.docId;
                const isOwnRecord = ownerId === user?.docId;
                const canEdit = isRecordInCurrentConsent(r, active);
                return (
                  <PatientRecordCard
                    key={r._id}
                    record={r}
                    isOwnRecord={isOwnRecord}
                    canEdit={canEdit}
                    onResumeDraft={handleResumeDraft}
                  />
                );
              })
            ) : (
              <p className="text-sm text-slate-500 text-center py-3">
                No records yet. Click Enter Record to add visit details.
              </p>
            )}
          </div>
        )}

        {isExpiredConsent && (
          <div className="mt-4 p-4 rounded-lg bg-yellow-50 border border-yellow-200">
            <div className="flex items-start gap-3 mb-3">
              <AlertCircle className="w-4 h-4 text-yellow-700 mt-0.5" />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Consent Expired</h4>
                <p className="text-sm text-slate-600 mt-1">
                  Read-only view of prior entries; request new consent to edit.
                </p>
              </div>
            </div>
            {patientRecords.map((r) => (
              <PatientRecordCard
                key={r._id}
                record={r}
                isOwnRecord={(r.doctorId || r.docId) === user?.docId}
                canEdit={false}
                onResumeDraft={handleResumeDraft}
              />
            ))}
          </div>
        )}

        {(isRevokedConsent || (!isActive && !isExpiredConsent)) && (
          <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-start gap-3 mb-3">
              <FileText className="w-4 h-4 text-slate-600 mt-0.5" />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  {isRevokedConsent ? 'Consent Revoked' : 'Consent Not Given'}
                </h4>
                <p className="text-sm text-slate-600 mt-1">
                  Use the New Patient tab to request consent again.
                </p>
              </div>
            </div>
            {patientRecords.map((r) => (
              <PatientRecordCard
                key={r._id}
                record={r}
                isOwnRecord={(r.doctorId || r.docId) === user?.docId}
                canEdit={false}
                onResumeDraft={handleResumeDraft}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Previous Patients</h2>
          <p className="text-slate-600 mt-1">
            View and manage records for patients you have treated or hold consent with.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/dashboard/doctor')}
            className="btn-outline text-sm py-1.5 px-3"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to portal
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-outline text-sm py-1.5 px-3"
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

      {creatingForPatientId && (
        <div className="card p-5 border-2 border-prana-200 space-y-3">
          <h3 className="font-bold text-slate-900">
            Enter Record — Patient {creatingForPatientId}
          </h3>
          <input
            className="input"
            value={newRecord.diagnosis}
            onChange={(e) => setNewRecord({ ...newRecord, diagnosis: e.target.value })}
            placeholder="Diagnosis"
          />
          <textarea
            className="input h-20"
            value={newRecord.problems}
            onChange={(e) => setNewRecord({ ...newRecord, problems: e.target.value })}
            placeholder="Problems"
          />
          <MedicationEditor
            items={newRecord.medicationList}
            onChange={(medicationList) => setNewRecord({ ...newRecord, medicationList })}
          />
          <input
            className="input"
            value={newRecord.medications}
            onChange={(e) => setNewRecord({ ...newRecord, medications: e.target.value })}
            placeholder="Legacy Medications Note (optional)"
          />
          <input
            className="input"
            value={newRecord.testsPerformed}
            onChange={(e) => setNewRecord({ ...newRecord, testsPerformed: e.target.value })}
            placeholder="Tests Performed"
          />
          <textarea
            className="input h-20"
            value={newRecord.reportSummary}
            onChange={(e) => setNewRecord({ ...newRecord, reportSummary: e.target.value })}
            placeholder="Report Summary"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!newRecord.diagnosis}
              onClick={() => handleCreateRecord(false)}
              className="btn-primary text-sm py-2 px-4"
            >
              Save Record
            </button>
            <button
              type="button"
              disabled={!newRecord.diagnosis}
              onClick={() => handleCreateRecord(true)}
              className="btn-outline text-sm py-2 px-4"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => setCreatingForPatientId(null)}
              className="btn-outline text-sm py-2 px-4"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {editingDraft && (
        <div className="card p-5 border-2 border-prana-200 space-y-3">
          <h3 className="font-bold text-slate-900">
            Edit Record — Patient {editingDraft.patientId}
          </h3>
          <input
            className="input"
            value={editingDraft.diagnosis}
            onChange={(e) => setEditingDraft({ ...editingDraft, diagnosis: e.target.value })}
            placeholder="Diagnosis"
          />
          <textarea
            className="input h-20"
            value={editingDraft.problems}
            onChange={(e) => setEditingDraft({ ...editingDraft, problems: e.target.value })}
            placeholder="Problems"
          />
          <MedicationEditor
            items={editingDraft.medicationList}
            onChange={(medicationList) => setEditingDraft({ ...editingDraft, medicationList })}
          />
          <input
            className="input"
            value={editingDraft.medications}
            onChange={(e) => setEditingDraft({ ...editingDraft, medications: e.target.value })}
            placeholder="Legacy Medications Note (optional)"
          />
          <input
            className="input"
            value={editingDraft.testsPerformed}
            onChange={(e) => setEditingDraft({ ...editingDraft, testsPerformed: e.target.value })}
            placeholder="Tests Performed"
          />
          <textarea
            className="input h-20"
            value={editingDraft.reportSummary}
            onChange={(e) => setEditingDraft({ ...editingDraft, reportSummary: e.target.value })}
            placeholder="Report Summary"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleSaveDraftUpdate(false)}
              className="btn-primary text-sm py-2 px-4"
            >
              Save Record
            </button>
            <button
              type="button"
              onClick={() => handleSaveDraftUpdate(true)}
              className="btn-outline text-sm py-2 px-4"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => setEditingDraft(null)}
              className="btn-outline text-sm py-2 px-4"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-8">
        <section className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900">
            Active Consent (Within 24h) ({activeConsentPatients.length})
          </h3>
          {activeConsentPatients.length > 0 ? (
            activeConsentPatients.map(renderPatientCard)
          ) : (
            <p className="text-sm text-slate-500">No patients with active consent.</p>
          )}
        </section>

        <section className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900">
            Expired Consent ({expiredConsentPatients.length})
          </h3>
          {expiredConsentPatients.length > 0 ? (
            expiredConsentPatients.map(renderPatientCard)
          ) : (
            <p className="text-sm text-slate-500">No patients with expired consent.</p>
          )}
        </section>

        <section className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900">
            Revoked / No Active Consent ({revokedOrNoConsentPatients.length})
          </h3>
          {revokedOrNoConsentPatients.length > 0 ? (
            revokedOrNoConsentPatients.map(renderPatientCard)
          ) : (
            <p className="text-sm text-slate-500">No patients in this category.</p>
          )}
        </section>
      </div>
    </div>
  );
}
