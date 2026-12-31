import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, UserPlus, ArrowLeft, Clock, Upload, X } from 'lucide-react';
import { consentsAPI, recordsAPI, patientsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MedicationEditor, MedicationTable } from '../components/MedicationList.jsx';
import QrCameraScanner from '../components/QrCameraScanner.jsx';
import { isAllowedReportImage, compressReportImage } from '../utils/imageUpload.js';

const getUploadUrl = (att) => (typeof att === 'string' ? att : att?.url || '');
const getUploadLabel = (att, idx) =>
  typeof att === 'object' && att?.name ? att.name : `Report ${idx + 1}`;

const UploadStrip = ({ uploads = [], onRemove }) => {
  if (!uploads.length) return null;
  return (
    <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 pt-1">
      {uploads.map((att, idx) => {
        const url = getUploadUrl(att);
        if (!url) return null;
        return (
          <div
            key={att?.publicId || url || idx}
            className="relative sm:w-28 rounded-xl overflow-hidden border border-prana-border bg-white shadow-card"
          >
            <a href={url} target="_blank" rel="noreferrer" className="block">
              <img src={url} alt={getUploadLabel(att, idx)} className="w-full sm:w-28 h-20 object-cover" />
              <div className="px-2 py-1 text-[11px] text-ink-muted truncate">
                {getUploadLabel(att, idx)}
              </div>
            </a>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(idx)}
                aria-label="Remove attachment"
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-prana-950/80 text-white flex items-center justify-center hover:bg-prana-950"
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

const emptyDraft = () => ({
  diagnosis: '',
  problems: '',
  medications: '',
  medicationList: [],
  testsPerformed: '',
  reportSummary: '',
  reportUploads: []
});

export default function DoctorNewPatient() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('qr');
  const [patientId, setPatientId] = useState('');
  const [qrPayload, setQrPayload] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [records, setRecords] = useState([]);
  const [emergencySummary, setEmergencySummary] = useState(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [consentStatus, setConsentStatus] = useState(null); // 'pending' | 'approved' | null
  const lastScannedRef = useRef('');

  const isExpired = (c) => c.expiresAt && new Date(c.expiresAt) <= new Date();
  const isRevoked = (c) => c.status === 'revoked' || !!c.revokedAt;

  const refreshConsentAndRecords = async (pid = patientId) => {
    if (!pid) return;
    try {
      const { consents } = await consentsAPI.list();
      const matching = consents.filter(
        (c) => c.patientId === pid && c.doctorId === user?.docId
      );
      const active = matching.find(
        (c) => c.status === 'approved' && !isRevoked(c) && !isExpired(c)
      );
      if (active) {
        setConsentStatus('approved');
        const [{ records: allRecords }, summaryRes] = await Promise.all([
          recordsAPI.list(),
          patientsAPI.getEmergencySummary(pid).catch(() => ({ emergencySummary: null }))
        ]);
        setRecords(allRecords.filter((r) => r.patientId === pid));
        setEmergencySummary(summaryRes?.emergencySummary || null);
        return;
      }
      const pending = matching.find((c) => c.status === 'pending' && !isRevoked(c));
      if (pending) {
        setConsentStatus('pending');
        setRecords([]);
        setEmergencySummary(null);
      }
    } catch (_) {
      // Ignore transient check errors
    }
  };

  useEffect(() => {
    if (consentStatus === 'approved' && patientId) {
      refreshConsentAndRecords(patientId);
    }
  }, [consentStatus, patientId]);

  const requestConsent = async (pid, method) => {
    const res = await consentsAPI.request({ patientId: pid, method });
    const status = res?.consent?.status === 'approved' ? 'approved' : 'pending';
    setConsentStatus(status);
    setSuccess(
      status === 'approved'
        ? `Consent active for patient ${pid}.`
        : `Consent requested for patient ${pid}. Waiting for patient approval.`
    );
    if (status === 'approved') {
      await refreshConsentAndRecords(pid);
    }
  };

  const submitQrPayloadText = useCallback(
    async (rawText) => {
      setLoading(true);
      setError('');
      setSuccess(null);
      try {
        const payload = JSON.parse(rawText);
        if (!payload.patientId) {
          setError('Invalid QR payload: missing patientId');
          return;
        }
        setPatientId(payload.patientId);
        await requestConsent(payload.patientId, payload.method || 'qr');
      } catch (err) {
        setError(err.message || 'Invalid QR payload');
      } finally {
        setLoading(false);
      }
    },
    [user?.docId]
  );

  const handleCameraScan = useCallback(
    (decodedText) => {
      if (loading || consentStatus) return;
      if (lastScannedRef.current === decodedText) return;
      lastScannedRef.current = decodedText;
      setQrPayload(decodedText);
      submitQrPayloadText(decodedText);
    },
    [loading, consentStatus, submitQrPayloadText]
  );

  const handleQRSubmit = async (e) => {
    e.preventDefault();
    await submitQrPayloadText(qrPayload);
  };

  const handlePatientIdSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(null);
    try {
      await requestConsent(patientId, 'patient_id');
    } catch (err) {
      setError(err.message || 'Failed to request consent');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (fileList) => {
    const picked = Array.from(fileList || []);
    if (!picked.length || !patientId) return;

    const valid = picked.filter(isAllowedReportImage);
    if (valid.length !== picked.length) {
      setError('Only JPG and PNG images are allowed.');
    } else {
      setError('');
    }
    if (!valid.length) return;

    setUploading(true);
    try {
      const compressed = await Promise.all(
        valid.map((file) => compressReportImage(file, { maxSide: 1600, quality: 0.78 }))
      );
      const res = await recordsAPI.uploadImages(patientId, compressed);
      const uploaded = res?.uploads || [];
      setDraft((prev) => ({
        ...prev,
        reportUploads: [...(prev.reportUploads || []), ...uploaded]
      }));
    } catch (err) {
      setError(err.message || 'Failed to compress or upload images');
    } finally {
      setUploading(false);
    }
  };

  const cleanMedications = (list) =>
    (list || []).filter((m) => m && m.name && m.name.trim());

  const saveRecord = async (isDraft, successMessage) => {
    setLoading(true);
    setError('');
    try {
      await recordsAPI.create({
        patientId,
        diagnosis: draft.diagnosis,
        problems: draft.problems,
        medications: draft.medications,
        medicationList: cleanMedications(draft.medicationList),
        testsPerformed: draft.testsPerformed,
        reportSummary: draft.reportSummary,
        reportUploads: Array.isArray(draft.reportUploads) ? draft.reportUploads : [],
        isDraft
      });
      await refreshConsentAndRecords(patientId);
      if (!isDraft) {
        setDraft(emptyDraft());
      }
      setSuccess(successMessage);
    } catch (err) {
      setError(err.message || (isDraft ? 'Failed to save draft' : 'Failed to save record'));
    } finally {
      setLoading(false);
    }
  };

  const handleRecordSave = async (e) => {
    e.preventDefault();
    await saveRecord(false, 'Record saved successfully!');
  };

  const handleDraftSave = async (e) => {
    e.preventDefault();
    await saveRecord(true, 'Draft saved!');
  };

  const resetFlow = () => {
    lastScannedRef.current = '';
    setConsentStatus(null);
    setPatientId('');
    setQrPayload('');
    setRecords([]);
    setEmergencySummary(null);
    setDraft(emptyDraft());
    setSuccess(null);
    setError('');
  };

  if (loading && !consentStatus) return null;

  const patientName = records.find((r) => r.patientName)?.patientName || '';

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">New Patient</h2>
          <p className="page-subtitle">
            Request consent to access a patient's records.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/doctor')}
          className="btn-outline btn-sm min-h-[40px] self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> Back to portal
        </button>
      </div>

      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="alert-success">
          {success}
        </div>
      )}

      {!consentStatus && (
        <div className="card space-y-5 max-w-2xl mx-auto">
          <div>
            <h3 className="font-display font-bold text-prana-900 text-lg">
              Enter Patient Consent Request
            </h3>
            <p className="text-sm text-ink-muted mt-1 leading-relaxed">
              Request consent from a patient to access their records. You can scan
              their QR code with your camera, paste the QR payload, or enter their patient ID.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-prana-mint border border-prana-border">
            <button
              type="button"
              onClick={() => setMode('qr')}
              className={
                mode === 'qr'
                  ? 'min-h-[40px] px-3 rounded-full text-sm font-display font-semibold bg-prana-600 text-white shadow-sm'
                  : 'min-h-[40px] px-3 rounded-full text-sm font-display font-medium text-ink-muted hover:text-prana-900'
              }
            >
              Scan QR
            </button>
            <button
              type="button"
              onClick={() => setMode('patient_id')}
              className={
                mode === 'patient_id'
                  ? 'min-h-[40px] px-3 rounded-full text-sm font-display font-semibold bg-prana-600 text-white shadow-sm'
                  : 'min-h-[40px] px-3 rounded-full text-sm font-display font-medium text-ink-muted hover:text-prana-900'
              }
            >
              Enter Patient ID
            </button>
          </div>

          {mode === 'qr' ? (
            <form onSubmit={handleQRSubmit} className="space-y-4">
              <QrCameraScanner active={mode === 'qr' && !consentStatus} onScan={handleCameraScan} />
              <div>
                <label className="label" htmlFor="qrPayload">Or Paste QR Payload (Fallback)</label>
                <textarea
                  id="qrPayload"
                  className="input h-24 font-mono text-xs"
                  placeholder="Paste the QR code payload here (JSON with patientId)..."
                  value={qrPayload}
                  onChange={(e) => setQrPayload(e.target.value)}
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full min-h-[44px]">
                {loading ? 'Processing…' : <><Shield className="w-4 h-4 shrink-0" /> Request Consent via QR</>}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePatientIdSubmit} className="space-y-4">
              <div>
                <label className="label" htmlFor="patientIdInput">Patient ID (10-digit) *</label>
                <input
                  id="patientIdInput"
                  className="input font-mono tabular-nums text-sm"
                  placeholder="e.g. 1234567890"
                  maxLength="10"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                />
              </div>
              <button type="submit" disabled={loading || !patientId} className="btn-primary w-full min-h-[44px]">
                {loading ? 'Requesting…' : <><UserPlus className="w-4 h-4 shrink-0" /> Request Consent</>}
              </button>
            </form>
          )}
        </div>
      )}

      {consentStatus === 'pending' && (
        <div className="rounded-2xl bg-prana-gold-soft border border-prana-gold/70 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-prana-gold-ink mt-0.5 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-prana-900 text-base">
                Pending Patient Approval
              </h3>
              <p className="text-sm text-prana-gold-ink/90 mt-1 leading-relaxed">
                Consent request sent to patient{' '}
                <span className="font-mono font-semibold">{patientId}</span>. Records and visit
                entry stay locked until approved.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => refreshConsentAndRecords(patientId)}
              className="btn-primary btn-sm min-h-[40px]"
            >
              Check Approval Status
            </button>
            <button onClick={resetFlow} className="btn-outline btn-sm min-h-[40px]">
              Start Over
            </button>
          </div>
        </div>
      )}

      {consentStatus === 'approved' && (
        <>
          <div className="rounded-2xl bg-prana-50 border border-prana-200 p-5 space-y-4">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-prana-700 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <h3 className="font-display font-bold text-prana-900 text-base">Consent Approved</h3>
                <p className="text-sm text-ink-muted mt-1">
                  You have 24-hour access to patient{' '}
                  <span className="font-mono font-semibold text-prana-800">{patientId}</span>'s records.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={resetFlow} className="btn-outline btn-sm min-h-[40px]">
                Start Over
              </button>
              <button
                onClick={() => navigate('/dashboard/doctor/previous-patients')}
                className="btn-primary btn-sm min-h-[40px]"
              >
                View Previous Patients
              </button>
            </div>
          </div>

          <div className="card space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-prana-border/80">
              <h3 className="font-display font-bold text-prana-900 text-lg">Patient Records</h3>
              <p className="text-xs text-ink-muted">
                {patientName ? <span className="font-display font-semibold text-prana-900">{patientName}</span> : 'Patient'}{' '}
                <span className="font-mono tabular-nums">({patientId})</span>
              </p>
            </div>

            {emergencySummary && (
              <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 border-l-4 border-l-rose-500 text-xs sm:text-sm text-ink space-y-1.5">
                <div className="font-display font-bold text-rose-800">
                  Allergy &amp; Emergency Summary
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
                  <div>
                    <span className="font-semibold text-rose-700/80 block text-[11px]">Allergies</span>
                    <span>{emergencySummary.allergies || 'None recorded'}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-rose-700/80 block text-[11px]">Blood Group</span>
                    <span className="font-display font-bold">{emergencySummary.bloodGroup || '—'}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-rose-700/80 block text-[11px]">Chronic Conditions</span>
                    <span>{emergencySummary.chronicConditions || '—'}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-rose-700/80 block text-[11px]">Emergency Contact</span>
                    <span className="font-mono tabular-nums">{emergencySummary.emergencyContact || '—'}</span>
                  </div>
                </div>
              </div>
            )}

            {records.length === 0 ? (
              <p className="text-sm text-ink-subtle text-center py-6 bg-prana-mint rounded-xl border border-dashed border-prana-border">
                No records found for this patient.
              </p>
            ) : (
              <div className="space-y-3">
                {records.map((r) => (
                  <div
                    key={r._id}
                    className="rounded-xl border border-prana-border border-l-4 border-l-prana-400 bg-prana-25 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display font-bold text-prana-900">
                          {r.diagnosis || 'Untitled Record'}
                        </h4>
                        <p className="text-xs text-ink-subtle tabular-nums mt-0.5">
                          {new Date(r.visitDate || r.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-sm text-ink-muted">
                      {r.problems && <p className="whitespace-pre-wrap leading-relaxed">{r.problems}</p>}
                      <MedicationTable medicationList={r.medicationList} legacyText={r.medications} />
                      {r.testsPerformed && <p className="whitespace-pre-wrap leading-relaxed">{r.testsPerformed}</p>}
                      {r.reportSummary && <p className="whitespace-pre-wrap leading-relaxed">{r.reportSummary}</p>}
                    </div>
                    {r.reportUploads?.length > 0 && (
                      <div className="pt-2">
                        <label className="text-xs font-display font-semibold text-prana-800 block mb-1">
                          Attachments
                        </label>
                        <UploadStrip uploads={r.reportUploads} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="pt-5 border-t border-prana-border space-y-4">
              <h4 className="font-display font-bold text-prana-900 text-lg">
                Create New Visit Record
              </h4>
              <form onSubmit={handleRecordSave} className="space-y-4">
                <div>
                  <label className="label" htmlFor="recordDiagnosis">Diagnosis *</label>
                  <input
                    id="recordDiagnosis"
                    className="input"
                    value={draft.diagnosis}
                    onChange={(e) => setDraft({ ...draft, diagnosis: e.target.value })}
                    placeholder="e.g. Hypertension"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="recordProblems">Problems</label>
                  <textarea
                    id="recordProblems"
                    className="input h-24"
                    value={draft.problems}
                    onChange={(e) => setDraft({ ...draft, problems: e.target.value })}
                    placeholder="Enter clinical problems..."
                  />
                </div>
                <MedicationEditor
                  items={draft.medicationList}
                  onChange={(medicationList) => setDraft({ ...draft, medicationList })}
                />
                <div>
                  <label className="label" htmlFor="recordMedications">Legacy Medications Note (optional)</label>
                  <input
                    id="recordMedications"
                    className="input"
                    value={draft.medications}
                    onChange={(e) => setDraft({ ...draft, medications: e.target.value })}
                    placeholder="Optional free-text note for legacy records"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="recordTests">Tests Performed</label>
                  <input
                    id="recordTests"
                    className="input"
                    value={draft.testsPerformed}
                    onChange={(e) => setDraft({ ...draft, testsPerformed: e.target.value })}
                    placeholder="e.g. Blood pressure measurement, ECG"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="recordSummary">Report Summary</label>
                  <textarea
                    id="recordSummary"
                    className="input h-24"
                    value={draft.reportSummary}
                    onChange={(e) => setDraft({ ...draft, reportSummary: e.target.value })}
                    placeholder="Enter report summary..."
                  />
                </div>
                <div className="space-y-2.5 p-4 rounded-2xl bg-prana-mint border border-prana-border">
                  <label className="label mb-0 flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-prana-600 shrink-0" />
                    Report Images (JPG / PNG only, auto-compressed)
                  </label>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    multiple
                    disabled={uploading}
                    onChange={(e) => {
                      handleImageUpload(e.target.files);
                      e.target.value = '';
                    }}
                    className="block w-full text-sm text-ink-muted file:mr-3 file:py-2 file:px-4 file:rounded-full file:border file:border-prana-border file:text-xs file:font-display file:font-semibold file:bg-white file:text-prana-900 hover:file:bg-prana-50"
                  />
                  {uploading && (
                    <p className="text-xs text-ink-muted">Compressing and uploading images…</p>
                  )}
                  <UploadStrip
                    uploads={draft.reportUploads}
                    onRemove={(idx) =>
                      setDraft((prev) => ({
                        ...prev,
                        reportUploads: (prev.reportUploads || []).filter((_, i) => i !== idx)
                      }))
                    }
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={loading || uploading || !draft.diagnosis}
                    className="flex-1 btn-primary min-h-[44px]"
                  >
                    {loading ? 'Saving…' : 'Save Record'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDraftSave}
                    disabled={loading || uploading || !draft.diagnosis}
                    className="flex-1 btn-outline min-h-[44px]"
                  >
                    Save Draft
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
