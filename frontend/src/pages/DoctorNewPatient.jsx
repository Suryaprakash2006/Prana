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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">New Patient</h2>
          <p className="text-slate-600 mt-1">
            Request consent to access a patient's records.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/doctor')}
          className="btn-outline text-sm py-1.5 px-3"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to portal
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 rounded-lg bg-prana-50 border border-prana-100 text-sm text-prana-700">
          {success}
        </div>
      )}

      {!consentStatus && (
        <div className="card">
          <h3 className="font-bold text-slate-900 mb-3">Enter Patient Consent Request</h3>
          <p className="text-sm text-slate-600 mb-4">
            Request consent from a patient to access their records. You can scan
            their QR code with your camera, paste the QR payload, or enter their patient ID.
          </p>

          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setMode('qr')}
              className={mode === 'qr'
                ? 'flex-1 py-2 rounded-lg text-sm font-medium bg-prana-600 text-white'
                : 'flex-1 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}
            >
              Scan QR
            </button>
            <button
              type="button"
              onClick={() => setMode('patient_id')}
              className={mode === 'patient_id'
                ? 'flex-1 py-2 rounded-lg text-sm font-medium bg-prana-600 text-white'
                : 'flex-1 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'}
            >
              Enter Patient ID
            </button>
          </div>

          {mode === 'qr' ? (
            <form onSubmit={handleQRSubmit} className="space-y-4">
              <QrCameraScanner active={mode === 'qr' && !consentStatus} onScan={handleCameraScan} />
              <div>
                <label className="label">Or Paste QR Payload (Fallback)</label>
                <textarea
                  id="qrPayload"
                  className="input h-24"
                  placeholder="Paste the QR code payload here (JSON with patientId)..."
                  value={qrPayload}
                  onChange={(e) => setQrPayload(e.target.value)}
                />
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                {loading ? 'Processing…' : <><Shield className="w-3.5 h-3.5 mr-1.5" /> Request Consent via QR</>}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePatientIdSubmit} className="space-y-3">
              <div>
                <label className="label">Patient ID (10-digit) *</label>
                <input
                  id="patientIdInput"
                  className="input font-mono text-sm"
                  placeholder="e.g. 1234567890"
                  maxLength="10"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                />
              </div>
              <button type="submit" disabled={loading || !patientId} className="btn-primary w-full py-2.5">
                {loading ? 'Requesting…' : <><UserPlus className="w-3.5 h-3.5 mr-1.5" /> Request Consent</>}
              </button>
            </form>
          )}
        </div>
      )}

      {consentStatus === 'pending' && (
        <div className="card bg-yellow-50 border border-yellow-100">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-yellow-700 mt-0.5" />
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Pending Patient Approval</h3>
              <p className="text-sm text-slate-600 mt-1">
                Consent request sent to patient {patientId}. Records and visit entry stay locked until approved.
              </p>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => refreshConsentAndRecords(patientId)}
              className="btn-primary text-sm py-1.5 px-3"
            >
              Check Approval Status
            </button>
            <button onClick={resetFlow} className="btn-outline text-sm py-1.5 px-3">
              Start Over
            </button>
          </div>
        </div>
      )}

      {consentStatus === 'approved' && (
        <>
          <div className="card bg-prana-50 border border-prana-100">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-prana-700 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Consent Approved</h3>
                <p className="text-sm text-slate-600 mt-1">
                  You have 24-hour access to patient {patientId}'s records.
                </p>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={resetFlow} className="btn-outline text-sm py-1.5 px-3">
                Start Over
              </button>
              <button
                onClick={() => navigate('/dashboard/doctor/previous-patients')}
                className="btn-primary text-sm py-1.5 px-3"
              >
                View Previous Patients
              </button>
            </div>
          </div>

          <div className="card">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h3 className="font-bold text-slate-900">Patient Records</h3>
              <p className="text-xs text-slate-600">
                {patientName ? <span className="font-medium text-slate-800">{patientName}</span> : 'Patient'}{' '}
                <span className="font-mono">({patientId})</span>
              </p>
            </div>

            {emergencySummary && (
              <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-slate-800 space-y-1">
                <div className="font-semibold text-amber-900">Allergy &amp; Emergency Summary</div>
                <div><span className="font-medium">Allergies:</span> {emergencySummary.allergies || 'None recorded'}</div>
                <div><span className="font-medium">Blood Group:</span> {emergencySummary.bloodGroup || '—'}</div>
                <div><span className="font-medium">Chronic Conditions:</span> {emergencySummary.chronicConditions || '—'}</div>
                <div><span className="font-medium">Emergency Contact:</span> {emergencySummary.emergencyContact || '—'}</div>
              </div>
            )}

            {records.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">
                No records found for this patient.
              </p>
            ) : (
              records.map((r) => (
                <div key={r._id} className="card p-4 border-l-4 border-l-slate-400 mb-3">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-bold text-slate-900">{r.diagnosis || 'Untitled Record'}</h4>
                      <p className="text-xs text-slate-500">
                        {new Date(r.visitDate || r.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1 text-sm text-slate-600">
                    {r.problems && <p className="whitespace-pre-wrap">{r.problems}</p>}
                    <MedicationTable medicationList={r.medicationList} legacyText={r.medications} />
                    {r.testsPerformed && <p className="whitespace-pre-wrap">{r.testsPerformed}</p>}
                    {r.reportSummary && <p className="whitespace-pre-wrap">{r.reportSummary}</p>}
                  </div>
                  {r.reportUploads?.length > 0 && (
                    <div className="mt-3">
                      <label className="label text-xs uppercase">Attachments</label>
                      <UploadStrip uploads={r.reportUploads} />
                    </div>
                  )}
                </div>
              ))
            )}

            <div className="mt-4 pt-4 border-t border-slate-200">
              <h4 className="font-bold text-slate-900 mb-3">Create New Visit Record</h4>
              <form onSubmit={handleRecordSave} className="space-y-3">
                <div>
                  <label className="label">Diagnosis *</label>
                  <input
                    id="recordDiagnosis"
                    className="input"
                    value={draft.diagnosis}
                    onChange={(e) => setDraft({ ...draft, diagnosis: e.target.value })}
                    placeholder="e.g. Hypertension"
                  />
                </div>
                <div>
                  <label className="label">Problems</label>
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
                  <label className="label">Legacy Medications Note (optional)</label>
                  <input
                    id="recordMedications"
                    className="input"
                    value={draft.medications}
                    onChange={(e) => setDraft({ ...draft, medications: e.target.value })}
                    placeholder="Optional free-text note for legacy records"
                  />
                </div>
                <div>
                  <label className="label">Tests Performed</label>
                  <input
                    id="recordTests"
                    className="input"
                    value={draft.testsPerformed}
                    onChange={(e) => setDraft({ ...draft, testsPerformed: e.target.value })}
                    placeholder="e.g. Blood pressure measurement, ECG"
                  />
                </div>
                <div>
                  <label className="label">Report Summary</label>
                  <textarea
                    id="recordSummary"
                    className="input h-24"
                    value={draft.reportSummary}
                    onChange={(e) => setDraft({ ...draft, reportSummary: e.target.value })}
                    placeholder="Enter report summary..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="label flex items-center gap-1.5">
                    <Upload className="w-4 h-4" />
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
                    className="block text-sm text-slate-600"
                  />
                  {uploading && (
                    <p className="text-xs text-slate-500">Compressing and uploading images…</p>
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
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={loading || uploading || !draft.diagnosis}
                    className="flex-1 btn-primary py-2.5"
                  >
                    {loading ? 'Saving…' : 'Save Record'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDraftSave}
                    disabled={loading || uploading || !draft.diagnosis}
                    className="flex-1 btn-outline text-sm py-2.5"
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