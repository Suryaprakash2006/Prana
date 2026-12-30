import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  ArrowLeft,
  RefreshCw,
  Search,
  Upload,
  X,
  ChevronDown,
  ChevronRight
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

const emptyRecordForm = () => ({
  diagnosis: '',
  problems: '',
  medications: '',
  medicationList: [],
  testsPerformed: '',
  reportSummary: '',
  reportUploads: []
});

const UploadStrip = ({ uploads = [], onRemove }) => {
  if (!uploads.length) return null;
  return (
    <div className="flex flex-wrap gap-2.5 pt-1">
      {uploads.map((att, idx) => {
        const url = getUploadUrl(att);
        if (!url) return null;
        return (
          <div
            key={att?.publicId || url || idx}
            className="relative w-24 rounded-lg overflow-hidden border border-slate-200 bg-slate-50"
          >
            <a href={url} target="_blank" rel="noreferrer" className="block">
              <img src={url} alt={getUploadLabel(att, idx)} className="w-24 h-16 object-cover" />
              <div className="px-1.5 py-0.5 text-[10px] text-slate-600 truncate">
                {getUploadLabel(att, idx)}
              </div>
            </a>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(idx)}
                aria-label="Remove attachment"
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white flex items-center justify-center"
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

const RecordForm = ({
  title,
  value,
  onChange,
  onSave,
  onCancel,
  uploading,
  onFilesSelected
}) => (
  <div className="card p-4 border-2 border-prana-200 space-y-3">
    <h3 className="font-bold text-slate-900 text-sm">{title}</h3>
    <input
      className="input text-sm"
      value={value.diagnosis}
      onChange={(e) => onChange({ ...value, diagnosis: e.target.value })}
      placeholder="Diagnosis *"
    />
    <textarea
      className="input h-20 text-sm"
      value={value.problems}
      onChange={(e) => onChange({ ...value, problems: e.target.value })}
      placeholder="Problems"
    />
    <MedicationEditor
      items={value.medicationList}
      onChange={(medicationList) => onChange({ ...value, medicationList })}
    />
    <input
      className="input text-sm"
      value={value.medications}
      onChange={(e) => onChange({ ...value, medications: e.target.value })}
      placeholder="Legacy Medications Note (optional)"
    />
    <input
      className="input text-sm"
      value={value.testsPerformed}
      onChange={(e) => onChange({ ...value, testsPerformed: e.target.value })}
      placeholder="Tests Performed"
    />
    <textarea
      className="input h-20 text-sm"
      value={value.reportSummary}
      onChange={(e) => onChange({ ...value, reportSummary: e.target.value })}
      placeholder="Report Summary"
    />
    <div className="space-y-1.5">
      <label className="label text-xs flex items-center gap-1.5">
        <Upload className="w-3.5 h-3.5" /> Report Images (JPG / PNG)
      </label>
      <input
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        multiple
        disabled={uploading}
        onChange={(e) => {
          onFilesSelected(e.target.files);
          e.target.value = '';
        }}
        className="block text-xs text-slate-600"
      />
      {uploading && <p className="text-xs text-slate-500">Uploading…</p>}
      <UploadStrip
        uploads={value.reportUploads}
        onRemove={(idx) =>
          onChange({
            ...value,
            reportUploads: (value.reportUploads || []).filter((_, i) => i !== idx)
          })
        }
      />
    </div>
    <div className="flex gap-2 flex-wrap">
      <button
        type="button"
        disabled={!value.diagnosis || uploading}
        onClick={() => onSave(false)}
        className="btn-primary text-xs py-2 px-4"
      >
        Save Record
      </button>
      <button
        type="button"
        disabled={!value.diagnosis || uploading}
        onClick={() => onSave(true)}
        className="btn-outline text-xs py-2 px-4"
      >
        Save Draft
      </button>
      <button type="button" onClick={onCancel} className="btn-outline text-xs py-2 px-4">
        Cancel
      </button>
    </div>
  </div>
);

const PatientRecordRow = ({ record, canEdit, onResumeDraft }) => {
  const [open, setOpen] = useState(false);
  const docId = record.doctorId || record.docId || '—';
  const docLabel = record.doctorName ? `${record.doctorName} (${docId})` : docId;
  const hospLabel = record.hospitalName || `Hospital ${record.hospitalId || '—'}`;
  const dateLabel = new Date(record.visitDate || record.createdAt).toLocaleDateString();

  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 text-left min-w-0 flex-1"
        >
          {open ? (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 truncate">
              {record.diagnosis || 'Untitled Record'}
            </div>
            <div className="text-xs text-slate-500 truncate">
              {dateLabel} • {docLabel} • {hospLabel}
            </div>
          </div>
        </button>
        <div className="flex items-center gap-2 shrink-0">
          {canEdit && (
            <button
              type="button"
              onClick={() => onResumeDraft(record)}
              className="btn-outline text-xs py-1 px-2"
            >
              {record.isDraft ? 'Resume' : 'Edit'}
            </button>
          )}
          <span className="px-2 py-0.5 rounded-full bg-prana-50 text-prana-700 border border-prana-100 text-[11px] font-semibold">
            {record.isDraft ? 'Draft' : 'Verified'}
          </span>
        </div>
      </div>

      {open && (
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 space-y-2.5 text-sm text-slate-700">
          {record.vitals && (
            <div>
              <span className="text-xs font-semibold uppercase text-slate-500">Vitals: </span>
              {record.vitals}
            </div>
          )}
          {record.problems && (
            <div>
              <div className="text-xs font-semibold uppercase text-slate-500 mb-0.5">Problems</div>
              <p className="whitespace-pre-wrap">{record.problems}</p>
            </div>
          )}
          {(record.medicationList?.length > 0 || record.medications) && (
            <div>
              <div className="text-xs font-semibold uppercase text-slate-500 mb-1">Medications</div>
              <MedicationTable medicationList={record.medicationList} legacyText={record.medications} />
            </div>
          )}
          {record.testsPerformed && (
            <div>
              <div className="text-xs font-semibold uppercase text-slate-500 mb-0.5">Tests Performed</div>
              <p className="whitespace-pre-wrap">{record.testsPerformed}</p>
            </div>
          )}
          {record.reportSummary && (
            <div>
              <div className="text-xs font-semibold uppercase text-slate-500 mb-0.5">Report Summary</div>
              <p className="whitespace-pre-wrap">{record.reportSummary}</p>
            </div>
          )}
          {record.reportUploads?.length > 0 && <UploadStrip uploads={record.reportUploads} />}
        </div>
      )}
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
  const [uploadingTarget, setUploadingTarget] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const [tab, setTab] = useState('active'); // active | expired | revoked | all
  const [expandedPatients, setExpandedPatients] = useState(() => new Set());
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
      setConsents((consentRes.consents || []).filter((c) => c.doctorId === user?.docId));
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
    return grantedAt ? new Date(record.createdAt) >= new Date(grantedAt) : false;
  };

  const cleanMedications = (list) =>
    (list || []).filter((m) => m && m.name && m.name.trim());

  const handleImageUpload = async (fileList, target, patientId) => {
    const picked = Array.from(fileList || []);
    if (!picked.length || !patientId) return;

    const valid = picked.filter(isAllowedReportImage);
    setError(valid.length !== picked.length ? 'Only JPG and PNG images are allowed.' : '');
    if (!valid.length) return;

    setUploadingTarget(target);
    try {
      const compressed = await Promise.all(
        valid.map((file) => compressReportImage(file, { maxSide: 1600, quality: 0.78 }))
      );
      const res = await recordsAPI.uploadImages(patientId, compressed);
      const uploaded = res?.uploads || [];
      if (target === 'create') {
        setNewRecord((prev) => ({ ...prev, reportUploads: [...prev.reportUploads, ...uploaded] }));
      } else if (target === 'edit') {
        setEditingDraft((prev) =>
          prev ? { ...prev, reportUploads: [...prev.reportUploads, ...uploaded] } : prev
        );
      }
    } catch (err) {
      setError(err.message || 'Failed to upload images');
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
        ...editingDraft,
        medicationList: cleanMedications(editingDraft.medicationList),
        isDraft
      });
      setEditingDraft(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to update record');
    }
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
        ...newRecord,
        medicationList: cleanMedications(newRecord.medicationList),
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
      if (r.hospitalId && !map.has(r.hospitalId)) {
        map.set(r.hospitalId, r.hospitalName ? `${r.hospitalName} (${r.hospitalId})` : r.hospitalId);
      }
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [records]);

  const patientEntries = useMemo(() => {
    const byPatient = new Map();
    consents.forEach((c) => {
      if (!byPatient.has(c.patientId)) byPatient.set(c.patientId, { consents: [], name: '' });
      const entry = byPatient.get(c.patientId);
      entry.consents.push(c);
      if (c.patientName) entry.name = c.patientName;
    });
    records.forEach((r) => {
      if (!byPatient.has(r.patientId)) byPatient.set(r.patientId, { consents: [], name: '' });
      const entry = byPatient.get(r.patientId);
      if (r.patientName) entry.name = r.patientName;
    });

    const q = diagnosisSearch.trim().toLowerCase();
    return Array.from(byPatient.entries()).map(([patientId, { consents: pcs, name }]) => {
      const active = pcs.find((c) => c.status === 'approved' && !isRevoked(c) && !isExpired(c));
      const revoked = pcs.find((c) => isRevoked(c));
      const expired = pcs.find((c) => isExpired(c));
      const category = active ? 'active' : expired ? 'expired' : revoked ? 'revoked' : 'none';

      const patientRecords = records.filter((r) => {
        if (r.patientId !== patientId) return false;
        if (hospitalFilter !== 'all' && r.hospitalId !== hospitalFilter) return false;
        if (statusFilter === 'draft' && !r.isDraft) return false;
        if (statusFilter === 'verified' && r.isDraft) return false;
        if (q && !(r.diagnosis || '').toLowerCase().includes(q)) return false;
        return true;
      });

      return { patientId, name, active, category, patientRecords };
    });
  }, [consents, records, diagnosisSearch, hospitalFilter, statusFilter]);

  const counts = {
    active: patientEntries.filter((p) => p.category === 'active').length,
    expired: patientEntries.filter((p) => p.category === 'expired').length,
    revoked: patientEntries.filter((p) => p.category === 'revoked' || p.category === 'none').length
  };

  const visiblePatients = useMemo(() => {
    if (tab === 'all') return patientEntries;
    if (tab === 'revoked') {
      return patientEntries.filter((p) => p.category === 'revoked' || p.category === 'none');
    }
    return patientEntries.filter((p) => p.category === tab);
  }, [patientEntries, tab]);

  const togglePatient = (pid) => {
    setExpandedPatients((prev) => {
      const next = new Set(prev);
      if (next.has(pid)) next.delete(pid);
      else next.add(pid);
      return next;
    });
  };

  if (loading) return null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Previous Patients</h2>
          <p className="text-slate-600 text-sm mt-0.5">
            Select a patient to view records or log a visit.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/dashboard/doctor')} className="btn-outline text-sm py-1.5 px-3">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to portal
          </button>
          <button onClick={handleRefresh} disabled={refreshing} className="btn-outline text-sm py-1.5 px-3">
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Consent group tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {[
          { id: 'active', label: `Active (${counts.active})` },
          { id: 'expired', label: `Expired (${counts.expired})` },
          { id: 'revoked', label: `Revoked / None (${counts.revoked})` },
          { id: 'all', label: `All (${patientEntries.length})` }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={
              tab === t.id
                ? 'px-3 py-1.5 rounded-full text-xs font-semibold bg-prana-600 text-white'
                : 'px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Compact filters */}
      <div className="card p-3 grid sm:grid-cols-3 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input pl-9 text-sm py-1.5"
            placeholder="Search diagnosis..."
            value={diagnosisSearch}
            onChange={(e) => setDiagnosisSearch(e.target.value)}
          />
        </div>
        <select
          className="input text-sm py-1.5"
          value={hospitalFilter}
          onChange={(e) => setHospitalFilter(e.target.value)}
        >
          <option value="all">All Hospitals</option>
          {hospitals.map((h) => (
            <option key={h.id} value={h.id}>{h.label}</option>
          ))}
        </select>
        <select
          className="input text-sm py-1.5"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Records</option>
          <option value="verified">Verified</option>
          <option value="draft">Drafts</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      {creatingForPatientId && (
        <RecordForm
          title={`New Record — ${formatPatientHeading(creatingForPatientId, patientEntries.find((p) => p.patientId === creatingForPatientId)?.name)}`}
          value={newRecord}
          onChange={setNewRecord}
          onSave={handleCreateRecord}
          onCancel={() => setCreatingForPatientId(null)}
          uploading={uploadingTarget === 'create'}
          onFilesSelected={(files) => handleImageUpload(files, 'create', creatingForPatientId)}
        />
      )}

      {editingDraft && (
        <RecordForm
          title={`Edit Record — ${formatPatientHeading(editingDraft.patientId, patientEntries.find((p) => p.patientId === editingDraft.patientId)?.name)}`}
          value={editingDraft}
          onChange={setEditingDraft}
          onSave={handleSaveDraftUpdate}
          onCancel={() => setEditingDraft(null)}
          uploading={uploadingTarget === 'edit'}
          onFilesSelected={(files) => handleImageUpload(files, 'edit', editingDraft.patientId)}
        />
      )}

      <div className="space-y-2.5">
        {visiblePatients.length === 0 ? (
          <div className="card p-6 text-center text-sm text-slate-500">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-25" />
            No patients in this view.
          </div>
        ) : (
          visiblePatients.map(({ patientId, name, active, category, patientRecords }) => {
            const isOpen = expandedPatients.has(patientId);
            const isActive = category === 'active';
            const badgeClass = isActive
              ? 'bg-prana-50 text-prana-700 border-prana-100'
              : category === 'expired'
                ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                : 'bg-slate-100 text-slate-600 border-slate-200';
            const badgeText = isActive
              ? `Active (${timeRemaining(active)})`
              : category === 'expired'
                ? 'Expired'
                : category === 'revoked'
                  ? 'Revoked'
                  : 'No Consent';

            return (
              <div key={patientId} className="card p-0 overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => togglePatient(patientId)}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-sm truncate">
                        {formatPatientHeading(patientId, name)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {patientRecords.length} record{patientRecords.length === 1 ? '' : 's'}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {isActive && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDraft(null);
                          setCreatingForPatientId(patientId);
                          setNewRecord(emptyRecordForm());
                        }}
                        className="btn-primary text-xs py-1 px-2.5"
                      >
                        + Visit
                      </button>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badgeClass}`}>
                      {badgeText}
                    </span>
                  </div>
                </div>

                {isOpen && (
                  <div className="px-4 pb-4 pt-3 border-t border-slate-100 bg-slate-50/40 space-y-3">
                    {isActive && <EmergencySummaryCard patientId={patientId} readOnly />}

                    {patientRecords.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-3">
                        No matching records for this patient.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {patientRecords.map((r) => (
                          <PatientRecordRow
                            key={r._id}
                            record={r}
                            canEdit={isActive && isRecordInCurrentConsent(r, active)}
                            onResumeDraft={handleResumeDraft}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
