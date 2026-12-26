import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Stethoscope, Shield, Building2, RefreshCw } from 'lucide-react';
import { recordsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function DoctorRecords() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadRecords();
  }, []);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const { records } = await recordsAPI.list();
      setRecords(records);
    } catch (err) {
      setError(err.message || 'Failed to load records');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRecords();
    setRefreshing(false);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const patientId = document.getElementById('recordPatientId').value;
      const diagnosis = document.getElementById('recordDiagnosis').value;
      const notes = document.getElementById('recordNotes').value;
      const vitals = document.getElementById('recordVitals').value;
      const prescriptions = document.getElementById('recordPrescriptions').value;
      const tags = document.getElementById('recordTags').value
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      await recordsAPI.create({
        patientId,
        diagnosis,
        notes,
        vitals,
        prescriptions,
        tags
      });
      await loadRecords();
      e.target.reset();
    } catch (err) {
      setError(err.message || 'Failed to create record');
    } finally {
      setCreating(false);
    }
  };

  if (loading) return null;

  const myRecords = records.filter((r) => r.docId === user.docId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Clinical Records</h2>
          <p className="text-slate-600 mt-1">
            Create and view clinical records for consented patients.
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-outline text-sm py-1.5 px-3"
        >
          {refreshing ? 'Refreshing…' : <RefreshCw className="w-3.5 h-3.5 mr-1.5" />}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      {!user.hospitalId || user.verificationStatus !== 'verified' ? (
        <div className="card bg-yellow-50 border border-yellow-100">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-yellow-700 mt-0.5" />
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Not Authorized</h3>
              <p className="text-sm text-slate-600 mt-1">
                You must be a verified doctor affiliated with a hospital to create records.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      <div className="card">
        <h3 className="font-bold text-slate-900 mb-3">Create Clinical Record</h3>
        {!user.hospitalId || user.verificationStatus !== 'verified' ? (
          <p className="text-sm text-slate-600">
            Complete hospital verification (Stage 2) before creating records.
          </p>
        ) : (
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="label">Patient ID (10-digit) *</label>
              <input
                id="recordPatientId"
                className="input"
                placeholder="e.g. 1234567890"
                maxLength="10"
                required
              />
            </div>
            <div>
              <label className="label">Diagnosis *</label>
              <input
                id="recordDiagnosis"
                className="input"
                placeholder="e.g. Hypertension"
                required
              />
            </div>
            <div>
              <label className="label">Clinical Notes</label>
              <textarea
                id="recordNotes"
                className="input"
                rows="3"
                placeholder="Enter clinical notes..."
              />
            </div>
            <div>
              <label className="label">Vitals</label>
              <input
                id="recordVitals"
                className="input"
                placeholder="e.g. BP 140/90, HR 78"
              />
            </div>
            <div>
              <label className="label">Prescription</label>
              <textarea
                id="recordPrescriptions"
                className="input"
                rows="2"
                placeholder="e.g. Amlodipine 5mg once daily"
              />
            </div>
            <div>
              <label className="label">Tags (comma-separated)</label>
              <input
                id="recordTags"
                className="input"
                placeholder="e.g. hypertension, follow-up"
              />
            </div>
            <button type="submit" disabled={creating} className="btn-primary w-full py-2.5">
              {creating ? 'Creating…' : (
                <>
                  <FileText className="w-3.5 h-3.5 mr-1.5" /> Create Record
                </>
              )}
            </button>
          </form>
        )}
      </div>

      <div className="card">
        <h3 className="font-bold text-slate-900 mb-3">My Records</h3>
        {myRecords.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">
            No records created yet. Create one above for a consented patient.
          </p>
        ) : (
          myRecords.map((r) => (
            <div key={r._id} className="card p-4 border-l-4 border-l-slate-400 mb-3">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-bold text-slate-900">{r.diagnosis || 'Untitled'}</h4>
                  <p className="text-xs text-slate-500">
                    Patient: {r.patientId} • {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="space-y-1 text-sm text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Stethoscope className="w-3 h-3 flex-shrink-0" />
                  <span>Doctor: {r.docId}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Building2 className="w-3 h-3 flex-shrink-0" />
                  <span>Hospital: {r.hospitalId}</span>
                </p>
                {r.notes && (
                  <p className="flex items-start gap-1.5">
                    <span className="w-3 h-3 flex-shrink-0 mt-0.5" />
                    <span className="whitespace-pre-wrap">{r.notes}</span>
                  </p>
                )}
                {r.prescriptions && (
                  <p className="flex items-start gap-1.5">
                    <span className="w-3 h-3 flex-shrink-0 mt-0.5" />
                    <span className="font-medium text-prana-700">{r.prescriptions}</span>
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
