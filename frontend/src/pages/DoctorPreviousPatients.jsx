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
    <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 pt-1">
      {uploads.map((att, idx) => {
        const url = getUploadUrl(att);
        if (!url) return null;
        return (
          <div
            key={att?.publicId || url || idx}
            className="relative sm:w-24 rounded-xl overflow-hidden border border-prana-border bg-white shadow-card"
          >
            <a href={url} target="_blank" rel="noreferrer" className="block">
              <img src={url} alt={getUploadLabel(att, idx)} className="w-full sm:w-24 h-20 sm:h-16 object-cover" />
              <div className="px-1.5 py-1 text-[10px] text-ink-muted truncate">
                {getUploadLabel(att, idx)}
              </div>
            </a>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(idx)}
                aria-label="Remove attachment"
                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-prana-950/80 text-white flex items-center justify-center hover:bg-prana-950"
              >
                <X className="w-3.5 h-3.5" />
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
  <div className="card border-2 border-prana-300 shadow-elevated space-y-4">
    <h3 className="font-display font-bold text-prana-900 text-base">{title}</h3>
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
    <div className="space-y-2 p-3.5 rounded-xl bg-prana-mint border border-prana-border">
      <label className="label mb-0 text-xs flex items-center gap-1.5">
        <Upload className="w-3.5 h-3.5 text-prana-600 shrink-0" /> Report Images (JPG / PNG)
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
        className="block w-full text-xs text-ink-muted file:mr-3 file:py-1.5 file:px-3.5 file:rounded-full file:border file:border-prana-border file:text-xs file:font-display file:font-semibold file:bg-white file:text-prana-900 hover:file:bg-prana-50"
      />
      {uploading && <p className="text-xs text-ink-muted">Uploading…</p>}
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
    <div className="flex flex-col sm:flex-row gap-2 flex-wrap pt-1">
      <button
        type="button"
        disabled={!value.diagnosis || uploading}
        onClick={() => onSave(false)}
        className="btn-primary btn-sm min-h-[40px] flex-1 sm:flex-none px-5"
      >
        Save Record
      </button>
      <button
        type="button"
        disabled={!value.diagnosis || uploading}
        onClick={() => onSave(true)}
        className="btn-outline btn-sm min-h-[40px] flex-1 sm:flex-none px-5"
      >
        Save Draft
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="btn-outline btn-sm min-h-[40px] flex-1 sm:flex-none px-5"
      >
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
    <div className="rounded-xl border border-prana-border bg-white overflow-hidden min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2.5 text-left min-w-0 flex-1 focus-outline rounded-lg"
        >
          <span className="w-6 h-6 rounded-md bg-prana-mint text-prana-700 flex items-center justify-center shrink-0">
            {open ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-display font-semibold text-prana-900 truncate">
              {record.diagnosis || 'Untitled Record'}
            </div>
            <div className="text-xs text-ink-muted truncate tabular-nums">
              {dateLabel} • {docLabel} • {hospLabel}
            </div>
          </div>
        </button>
        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          {canEdit && (
            <button
              type="button"
              onClick={() => onResumeDraft(record)}
              className="btn-outline btn-sm min-h-[36px]"
            >
              {record.isDraft ? 'Resume' : 'Edit'}
            </button>
          )}
          <span className={record.isDraft ? 'badge-pending' : 'badge-verified'}>
            {record.isDraft ? 'Draft' : 'Verified'}
          </span>
        </div>
      </div>

      {open && (
        <div className="px-4 py-3.5 border-t border-prana-border/70 bg-prana-25 space-y-3 text-sm text-ink-muted">
          {record.vitals && (
            <div>
              <span className="text-xs font-display font-semibold text-prana-800">Vitals: </span>
              <span className="text-ink">{record.vitals}</span>
            </div>
          )}
          {record.problems && (
            <div>
              <div className="text-xs font-display font-semibold text-prana-800 mb-0.5">Problems</div>
              <p className="whitespace-pre-wrap leading-relaxed">{record.problems}</p>
            </div>
          )}
          {(record.medicationList?.length > 0 || record.medications) && (
            <div>
              <div className="text-xs font-display font-semibold text-prana-800 mb-1">Medications</div>
              <MedicationTable medicationList={record.medicationList} legacyText={record.medications} />
            </div>
          )}
          {record.testsPerformed && (
            <div>
              <div className="text-xs font-display font-semibold text-prana-800 mb-0.5">Tests Performed</div>
              <p className="whitespace-pre-wrap leading-relaxed">{record.testsPerformed}</p>
            </div>
          )}
          {record.reportSummary && (
            <div>
              <div className="text-xs font-display font-semibold text-prana-800 mb-0.5">Report Summary</div>
              <p className="whitespace-pre-wrap leading-relaxed">{record.reportSummary}</p>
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
    <div className="space-y-5 sm:space-y-6">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">Previous Patients</h2>
          <p className="page-subtitle">
            Select a patient to view records or log a visit.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button onClick={() => navigate('/dashboard/doctor')} className="btn-outline btn-sm min-h-[40px]">
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> Back to portal
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label="Refresh patients"
            className="btn-outline btn-sm min-h-[40px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Consent group tabs */}
      <div className="flex gap-2 flex-wrap">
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
            className={tab === t.id ? 'tab-pill-active' : 'tab-pill-idle'}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Compact filters */}
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            className="input pl-10 text-sm"
            placeholder="Search diagnosis..."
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
          <option value="verified">Verified</option>
          <option value="draft">Drafts</option>
        </select>
      </div>

      {error && (
        <div className="alert-error">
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

      <div className="space-y-3">
        {visiblePatients.length === 0 ? (
          <div className="card p-10 text-center text-sm text-ink-muted">
            <span className="w-12 h-12 rounded-2xl bg-prana-mint text-prana-400 flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6" />
            </span>
            No patients in this view.
          </div>
        ) : (
          visiblePatients.map(({ patientId, name, active, category, patientRecords }) => {
            const isOpen = expandedPatients.has(patientId);
            const isActive = category === 'active';
            const badgeClass = isActive
              ? 'badge-verified'
              : category === 'expired'
                ? 'badge-pending'
                : 'badge-neutral';
            const badgeText = isActive
              ? `Active (${timeRemaining(active)})`
              : category === 'expired'
                ? 'Expired'
                : category === 'revoked'
                  ? 'Revoked'
                  : 'No Consent';

            return (
              <div
                key={patientId}
                className={`card p-0 overflow-hidden border-l-4 ${
                  isActive
                    ? 'border-l-prana-500'
                    : category === 'expired'
                      ? 'border-l-prana-gold'
                      : 'border-l-slate-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => togglePatient(patientId)}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1 focus-outline rounded-lg"
                  >
                    <span className="w-7 h-7 rounded-lg bg-prana-mint text-prana-700 flex items-center justify-center shrink-0">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-bold text-prana-900 text-sm sm:text-base truncate">
                        {formatPatientHeading(patientId, name)}
                      </div>
                      <div className="text-xs text-ink-muted tabular-nums">
                        {patientRecords.length} record{patientRecords.length === 1 ? '' : 's'}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 flex-wrap self-end sm:self-center shrink-0">
                    {isActive && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDraft(null);
                          setCreatingForPatientId(patientId);
                          setNewRecord(emptyRecordForm());
                        }}
                        className="btn-primary btn-sm min-h-[38px]"
                      >
                        + Visit
                      </button>
                    )}
                    <span className={badgeClass}>{badgeText}</span>
                  </div>
                </div>

                {isOpen && (
                  <div className="px-4 pb-5 pt-4 border-t border-prana-border/80 bg-prana-mint/60 space-y-3.5">
                    {isActive && <EmergencySummaryCard patientId={patientId} readOnly />}

                    {patientRecords.length === 0 ? (
                      <p className="text-xs text-ink-subtle text-center py-4 bg-white rounded-xl border border-dashed border-prana-border">
                        No matching records for this patient.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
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
