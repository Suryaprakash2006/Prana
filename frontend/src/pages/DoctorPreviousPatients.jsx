import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  FileText,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  Stethoscope,
  Building2,
  Search,
  Upload,
  X
} from 'lucide-react';
import { consentsAPI, recordsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MedicationEditor, MedicationTable } from '../components/MedicationList.jsx';
import EmergencySummaryCard from '../components/EmergencySummaryCard.jsx';
import { isAllowedReportImage, compressReportImage } from '../utils/imageUpload.js';

const formatPatientHeading = (patientId, patientName) =>
  patientName ? `${patientName} (${patientId})` : `Patient ${patientId}`;

const getUploadUrl = (att) => (typeof att === 'string' ? att : att?.url || '');
const getUploadLabel = (att, idx) =>
  typeof att === 'object' && att?.name ? att.name : `Report ${idx + 1}`;

const UploadStrip = ({ uploads = [], onRemove }) => {
  if (!uploads.length) return null;
  return (
    <div className="flex flex-wrap gap-3 pt-1">
      {uploads.map((att, idx) => {
        const url = getUploadUrl(att);
        if (!url) return null;
        return (
          <div
            key={att?.publicId || url || idx}
            className="relative w-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-50"
          >
            <a href={url} target="_blank" rel="noreferrer" className="block">
              <img src={url} alt={getUploadLabel(att, idx)} className="w-28 h-20 object-cover" />
              <div className="px-2 py-1 text-[11px] text-slate-600 truncate">
                {getUploadLabel(att, idx)}
              </div>
            </a>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(idx)}
                aria-label="Remove attachment"
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

const PatientRecordCard = ({
  record,
  onResumeDraft,
  canEdit,
  isOwnRecord
}) => {
  const docId = record.doctorId || record.docId || '—';
  const docLabel = record.doctorName ? `${record.doctorName} (${docId})` : docId;
  const hospId = record.hospitalId || '—';
  const hospLabel = record.hospitalName
    ? `${record.hospitalName} (${hospId})`
    : `Hospital ${hospId}`;

  return (
    <div className="card p-4 border-l-4 border-l-prana-500 mb-3 bg-white">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-bold text-slate-900">{record.diagnosis || 'Untitled Record'}</h4>
            {!isOwnRecord && (
              <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                Other Doctor ({docLabel})
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <FileText className="w-3 h-3 flex-shrink-0" />
            Recorded{' '}
            {record.visitDate
              ? new Date(record.visitDate).toLocaleDateString()
              : new Date(record.createdAt).toLocaleDateString()}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {canEdit && (
            <button
              type="button"
              onClick={() => onResumeDraft(record)}
              className="btn-outline text-xs py-1 px-2.5"
            >
              {record.isDraft ? 'Resume Draft' : 'Edit Record'}
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-prana-50 text-prana-700 border border-prana-100 text-xs font-semibold">
            {record.isDraft ? 'Draft' : 'Verified'}
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4 text-sm text-slate-600 mb-3">
        <div className="flex items-center gap-1.5">
          <Stethoscope className="w-4 h-4 flex-shrink-0 text-slate-400" />
          <span className="font-medium">Doctor:</span> <span>{docLabel}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Building2 className="w-4 h-4 flex-shrink-0 text-slate-400" />
          <span className="font-medium">Hospital:</span> <span>{hospLabel}</span>
        </div>
      </div>

      {record.vitals && (
        <div className="mb-2">
          <label className="label text-xs uppercase">Vitals</label>
          <p className="text-sm text-slate-600">{record.vitals}</p>
        </div>
      )}
      {record.problems && (
        <div className="mb-2">
          <label className="label text-xs uppercase">Problems</label>
          <p className="text-sm text-slate-600 whitespace-pre-wrap">{record.problems}</p>
        </div>
      )}
      {(record.medicationList?.length > 0 || record.medications) && (
        <div className="mb-2">
          <label className="label text-xs uppercase">Medications</label>
          <MedicationTable medicationList={record.medicationList} legacyText={record.medications} />
        </div>
      )}
      {record.testsPerformed && (
        <div className="mb-2">
          <label className="label text-xs uppercase">Tests Performed</label>
          <p className="text-sm text-slate-600 whitespace-pre-wrap">{record.testsPerformed}</p>
        </div>
      )}
      {record.reportSummary && (
        <div className="mb-2">
          <label className="label text-xs uppercase">Report Summary</label>
          <p className="text-sm text-slate-600 whitespace-pre-wrap">{record.reportSummary}</p>
        </div>
      )}
      {record.reportUploads?.length > 0 && (
        <div className="mt-2">
          <label className="label text-xs uppercase">Attachments</label>
          <UploadStrip uploads={record.reportUploads} />
        </div>
      )}
    </div>
  );
};

const emptyRecordForm = () => ({
  diagnosis: '',
  problems: '',
  medications: '',
  medicationList: [],
  testsPerformed: '',
  reportSummary: '',
  reportUploads: []
});

export default function DoctorPreviousPatients() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [consents, setConsents] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploadingTarget, setUploadingTarget] = useState(null); // 'create' | 'edit' | null
  const [refreshing, setRefreshing] = useState(false);
  const [diagnosisSearch, setDiagnosisSearch] = useState('');
  const [hospitalFilter, setHospitalFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingDraft, setEditingDraft] = useState(null);
  const [creatingForPatientId, setCreatingForPatientId] = useState(null);
  const [newRecord, setNewRecord] = useState(emptyRecordForm);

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

  const handleImageUpload = async (fileList, target, patientId) => {
    const picked = Array.from(fileList || []);
    if (!picked.length || !patientId) return;

    const valid = picked.filter(isAllowedReportImage);
    if (valid.length !== picked.length) {
      setError('Only JPG and PNG images are allowed.');
    } else {
      setError('');
    }
    if (!valid.length) return;

    setUploadingTarget(target);
    try {
      const compressed = await Promise.all(
        valid.map((file) => compressReportImage(file, { maxSide: 1600, quality: 0.78 }))
      );
      const res = await recordsAPI.uploadImages(patientId, compressed);
      const uploaded = res?.uploads || [];

      if (target === 'create') {
        setNewRecord((prev) => ({
          ...prev,
          reportUploads: [...(prev.reportUploads || []), ...uploaded]
        }));
      } else if (target === 'edit') {
        setEditingDraft((prev) =>
          prev ? { ...prev, reportUploads: [...(prev.reportUploads || []), ...uploaded] } : prev
        );
      }
    } catch (err) {
      setError(err.message || 'Failed to compress or upload images');
    } finally {
      setUploadingTarget(null);
    }
  };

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
      reportSummary: record.reportSummary || '',
      reportUploads: Array.isArray(record.reportUploads) ? record.reportUploads : []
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
        reportUploads: editingDraft.reportUploads || [],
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
    setNewRecord(emptyRecordForm());
  };

  const handleCreateRecord = async (isDraft) => {
    if (!creatingForPatientId) return;
    const activeConsent = consents.find(
      (c) =>
        c.patientId === creatingForPatientId &&
        c.status === 'approved' &&
        !isRevoked(c) &&
        !isExpired(c)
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
        reportUploads: newRecord.reportUploads || [],
        isDraft
      });
      setCreatingForPatientId(null);
      setNewRecord(emptyRecordForm());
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

  const hospitals = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      if (!r.hospitalId) return;
      if (!map.has(r.hospitalId)) {
        map.set(
          r.hospitalId,
          r.hospitalName ? `${r.hospitalName} (${r.hospitalId})` : `Hospital ${r.hospitalId}`
        );
      }
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [records]);

  const hasActiveRecordFilter =
    diagnosisSearch.trim().length > 0 || hospitalFilter !== 'all' || statusFilter !== 'all';

  const filterPatientRecords = (patientId) => {
    const q = diagnosisSearch.trim().toLowerCase();
    return records.filter((r) => {
      if (r.patientId !== patientId) return false;
      if (hospitalFilter !== 'all' && r.hospitalId !== hospitalFilter) return false;
      if (statusFilter === 'draft' && !r.isDraft) return false;
      if (statusFilter === 'verified' && r.isDraft) return false;
      if (q && !(r.diagnosis || '').toLowerCase().includes(q)) return false;
      return true;
    });
  };

  if (loading) return null;

  const patientMap = new Map();
  consents.forEach((c) => {
    if (!patientMap.has(c.patientId)) patientMap.set(c.patientId, []);
    patientMap.get(c.patientId).push(c);
  });
  records.forEach((r) => {
    if (!patientMap.has(r.patientId)) patientMap.set(r.patientId, []);
  });

  const patientNameMap = new Map();
  consents.forEach((c) => {
    if (c.patientId && c.patientName && !patientNameMap.has(c.patientId)) {
      patientNameMap.set(c.patientId, c.patientName);
    }
  });
  records.forEach((r) => {
    if (r.patientId && r.patientName && !patientNameMap.has(r.patientId)) {
      patientNameMap.set(r.patientId, r.patientName);
    }
  });

  const activeConsentPatients = [];
  const expiredConsentPatients = [];
  const revokedOrNoConsentPatients = [];

  Array.from(patientMap.entries()).forEach(([patientId, patientConsents]) => {
    const active = patientConsents.find(
      (c) => c.status === 'approved' && !isRevoked(c) && !isExpired(c)
    );
    const revoked = patientConsents.find((c) => isRevoked(c));
    const expired = patientConsents.find((c) => isExpired(c));
    const patientRecords = filterPatientRecords(patientId);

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
    const patientHeading = formatPatientHeading(patientId, patientNameMap.get(patientId));

    return (
      <div key={patientId} className="card p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-bold text-slate-900">{patientHeading}</h3>
            <p className="text-xs text-slate-600">
              {patientRecords.length} record(s) shown
            </p>
          </div>
          <span
            className={
              isActive
                ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-prana-50 text-prana-700 border-prana-100'
                : isExpiredConsent
                  ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-yellow-50 text-yellow-700 border-yellow-200'
                  : isRevokedConsent
                    ? 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-red-50 text-red-700 border-red-100'
                    : 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-slate-50 text-slate-700 border-slate-100'
            }
          >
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
          <>
            <EmergencySummaryCard patientId={patientId} readOnly />

            <div className="p-4 rounded-lg bg-prana-50 border border-prana-100">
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
                patientRecords.map((r) => (
                  <PatientRecordCard
                    key={r._id}
                    record={r}
                    isOwnRecord={(r.doctorId || r.docId) === user?.docId}
                    canEdit={isRecordInCurrentConsent(r, active)}
                    onResumeDraft={handleResumeDraft}
                  />
                ))
              ) : (
                <p className="text-sm text-slate-500 text-center py-3">
                  {hasActiveRecordFilter
                    ? 'No records match your diagnosis filter.'
                    : 'No records yet. Click Enter Record to add visit details.'}
                </p>
              )}
            </div>
          </>
        )}

        {isExpiredConsent && (
          <div className="p-4 rounded-lg bg-yellow-50 border border-yellow-200">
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
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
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
      <div className="flex items-center justify-between flex-wrap gap-3">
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

      <div className="card p-4 grid sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input pl-9 text-sm"
            placeholder="Filter by diagnosis name..."
            value={diagnosisSearch}
            onChange={(e) => setDiagnosisSearch(e.target.value)}
          />
        </div>
        <select
          className="input text-sm"
          value={hospitalFilter}
          onChange={(e) => setHospitalFilter(e.target.value)}
        >
          <option value="all">All Hospitals</option>
          {hospitals.map((h) => (
            <option key={h.id} value={h.id}>{h.label}</option>
          ))}
        </select>
        <select
          className="input text-sm"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Records</option>
          <option value="verified">Verified Only</option>
          <option value="draft">Drafts Only</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      {creatingForPatientId && (
        <div className="card p-5 border-2 border-prana-200 space-y-3">
          <h3 className="font-bold text-slate-900">
            Enter Record — {formatPatientHeading(creatingForPatientId, patientNameMap.get(creatingForPatientId))}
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
          <div className="space-y-2">
            <label className="label flex items-center gap-1.5">
              <Upload className="w-4 h-4" />
              Report Images (JPG / PNG only, auto-compressed)
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              multiple
              disabled={uploadingTarget === 'create'}
              onChange={(e) => {
                handleImageUpload(e.target.files, 'create', creatingForPatientId);
                e.target.value = '';
              }}
              className="block text-sm text-slate-600"
            />
            {uploadingTarget === 'create' && (
              <p className="text-xs text-slate-500">Compressing and uploading images…</p>
            )}
            <UploadStrip
              uploads={newRecord.reportUploads}
              onRemove={(idx) =>
                setNewRecord((prev) => ({
                  ...prev,
                  reportUploads: prev.reportUploads.filter((_, i) => i !== idx)
                }))
              }
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!newRecord.diagnosis || uploadingTarget === 'create'}
              onClick={() => handleCreateRecord(false)}
              className="btn-primary text-sm py-2 px-4"
            >
              Save Record
            </button>
            <button
              type="button"
              disabled={!newRecord.diagnosis || uploadingTarget === 'create'}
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
            Edit Record — {formatPatientHeading(editingDraft.patientId, patientNameMap.get(editingDraft.patientId))}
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
          <div className="space-y-2">
            <label className="label flex items-center gap-1.5">
              <Upload className="w-4 h-4" />
              Report Images (JPG / PNG only, auto-compressed)
            </label>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              multiple
              disabled={uploadingTarget === 'edit'}
              onChange={(e) => {
                handleImageUpload(e.target.files, 'edit', editingDraft.patientId);
                e.target.value = '';
              }}
              className="block text-sm text-slate-600"
            />
            {uploadingTarget === 'edit' && (
              <p className="text-xs text-slate-500">Compressing and uploading images…</p>
            )}
            <UploadStrip
              uploads={editingDraft.reportUploads}
              onRemove={(idx) =>
                setEditingDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        reportUploads: prev.reportUploads.filter((_, i) => i !== idx)
                      }
                    : prev
                )
              }
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={uploadingTarget === 'edit'}
              onClick={() => handleSaveDraftUpdate(false)}
              className="btn-primary text-sm py-2 px-4"
            >
              Save Record
            </button>
            <button
              type="button"
              disabled={uploadingTarget === 'edit'}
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
