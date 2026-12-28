import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, UserPlus, ArrowLeft, Clock } from 'lucide-react';
import { consentsAPI, recordsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MedicationEditor, MedicationTable } from '../components/MedicationList.jsx';
import QrCameraScanner from '../components/QrCameraScanner.jsx';

export default function DoctorNewPatient() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('qr');
  const [patientId, setPatientId] = useState('');
  const [qrPayload, setQrPayload] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [records, setRecords] = useState([]);
  const [draft, setDraft] = useState({
    diagnosis: '',
    problems: '',
    medications: '',
    medicationList: [],
    testsPerformed: '',
    reportSummary: '',
    reportUploads: ''
  });
  const [consentStatus, setConsentStatus] = useState(null); // 'pending' | 'approved' | null
  const lastScannedRef = useRef('');

  const isExpired = (c) => c.expiresAt && new Date(c.expiresAt) <= new Date();

  const refreshConsentAndRecords = async (pid = patientId) => {
    if (!pid) return;
    try {
      const { consents } = await consentsAPI.list();
      const matching = consents.filter(
        (c) => c.patientId === pid && c.doctorId === user?.docId
      );
      const active = matching.find((c) => c.status === 'approved' && !isExpired(c));
      if (active) {
        setConsentStatus('approved');
        const { records: allRecords } = await recordsAPI.list();
        setRecords(allRecords.filter((r) => r.patientId === pid));
        return;
      }
      const pending = matching.find((c) => c.status === 'pending');
      if (pending) {
        setConsentStatus('pending');
        setRecords([]);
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

  const submitQrPayloadText = async (rawText) => {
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
  };

  const handleCameraScan = useCallback(
    (decodedText) => {
      if (loading || consentStatus) return;
      if (lastScannedRef.current === decodedText) return;
      lastScannedRef.current = decodedText;
      setQrPayload(decodedText);
      submitQrPayloadText(decodedText);
    },
    [loading, consentStatus]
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

  const normalizeUploads = (value) => {
    if (Array.isArray(value)) return value;
    if (!value) return [];
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  };

  const cleanMedications = (list) =>
    (list || []).filter((m) => m && m.name && m.name.trim());

  const handleRecordSave = async (e) => {
    e.preventDefault();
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
        reportUploads: normalizeUploads(draft.reportUploads),
        isDraft: false
      });
      await refreshConsentAndRecords(patientId);
      setDraft({
        diagnosis: '',
        problems: '',
        medications: '',
        medicationList: [],
        testsPerformed: '',
        reportSummary: '',
        reportUploads: ''
      });
      setSuccess('Record saved successfully!');
    } catch (err) {
      setError(err.message || 'Failed to save record');
    } finally {
      setLoading(false);
    }
  };

  const handleDraftSave = async (e) => {
    e.preventDefault();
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
        reportUploads: normalizeUploads(draft.reportUploads),
        isDraft: true
      });
      await refreshConsentAndRecords(patientId);
      setSuccess('Draft saved!');
    } catch (err) {
      setError(err.message || 'Failed to save draft');
    } finally {
      setLoading(false);
    }
  };

  const resetFlow = () => {
    lastScannedRef.current = '';
    setConsentStatus(null);
    setPatientId('');
    setQrPayload('');
    setRecords([]);
    setSuccess(null);
    setError('');
  };

  if (loading && !consentStatus) return null;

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
            <h3 className="font-bold text-slate-900 mb-3">Patient Records</h3>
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
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={loading || !draft.diagnosis}
                    className="flex-1 btn-primary py-2.5"
                  >
                    {loading ? 'Saving…' : 'Save Record'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDraftSave}
                    disabled={loading || !draft.diagnosis}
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