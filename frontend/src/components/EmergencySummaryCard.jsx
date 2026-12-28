import { useState, useEffect, useCallback } from 'react';
import { HeartPulse, Pencil, Check, X } from 'lucide-react';
import { patientsAPI } from '../api.js';

const EMPTY_SUMMARY = {
  bloodGroup: '',
  allergies: '',
  chronicConditions: '',
  emergencyContact: ''
};

export default function EmergencySummaryCard({ patientId, readOnly = false }) {
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [draft, setDraft] = useState(EMPTY_SUMMARY);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    if (!patientId) {
      setSummary(EMPTY_SUMMARY);
      setDraft(EMPTY_SUMMARY);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await patientsAPI.getEmergencySummary(patientId);
      const next = { ...EMPTY_SUMMARY, ...(data?.emergencySummary || {}) };
      setSummary(next);
      setDraft(next);
    } catch (err) {
      setError(err.message || 'Failed to load emergency summary');
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    setEditing(false);
    loadSummary();
  }, [loadSummary]);

  const handleSave = async () => {
    if (!patientId || readOnly) return;
    setSaving(true);
    setError('');
    try {
      const data = await patientsAPI.updateEmergencySummary(patientId, draft);
      const next = { ...EMPTY_SUMMARY, ...(data?.emergencySummary || draft) };
      setSummary(next);
      setDraft(next);
      setEditing(false);
    } catch (err) {
      setError(err.message || 'Failed to save emergency summary');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card p-4 border-l-4 border-l-rose-500 bg-rose-50/40">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <HeartPulse className="w-5 h-5 text-rose-600" />
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Allergy &amp; Emergency Summary</h3>
            <p className="text-xs text-slate-500">
              {readOnly
                ? 'Read-only emergency reference from database'
                : 'Synced with your patient profile in database'}
            </p>
          </div>
        </div>

        {!readOnly && (
          !editing ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setDraft(summary);
                setEditing(true);
              }}
              className="btn-outline text-xs py-1 px-2.5 inline-flex items-center gap-1"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit
            </button>
          ) : (
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="btn-primary text-xs py-1 px-2.5 inline-flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> {saving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setDraft(summary);
                  setEditing(false);
                }}
                className="btn-outline text-xs py-1 px-2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        )}
      </div>

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-100 rounded px-2.5 py-1.5 mb-3">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-xs text-slate-500">Loading emergency summary…</p>
      ) : readOnly || !editing ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div>
            <span className="text-xs uppercase text-slate-500 block">Blood Group</span>
            <span className="font-semibold text-slate-900">{summary.bloodGroup || 'Not set'}</span>
          </div>
          <div>
            <span className="text-xs uppercase text-slate-500 block">Drug / Food Allergies</span>
            <span className="font-medium text-slate-900">{summary.allergies || 'None recorded'}</span>
          </div>
          <div>
            <span className="text-xs uppercase text-slate-500 block">Chronic Conditions</span>
            <span className="font-medium text-slate-900">{summary.chronicConditions || 'None recorded'}</span>
          </div>
          <div>
            <span className="text-xs uppercase text-slate-500 block">Emergency Contact</span>
            <span className="font-medium text-slate-900">{summary.emergencyContact || 'Not set'}</span>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <input
            className="input text-sm"
            placeholder="Blood group (e.g. O+)"
            value={draft.bloodGroup}
            onChange={(e) => setDraft({ ...draft, bloodGroup: e.target.value })}
          />
          <input
            className="input text-sm"
            placeholder="Allergies (e.g. Penicillin)"
            value={draft.allergies}
            onChange={(e) => setDraft({ ...draft, allergies: e.target.value })}
          />
          <input
            className="input text-sm"
            placeholder="Conditions (e.g. Asthma)"
            value={draft.chronicConditions}
            onChange={(e) => setDraft({ ...draft, chronicConditions: e.target.value })}
          />
          <input
            className="input text-sm"
            placeholder="Emergency contact (phone)"
            value={draft.emergencyContact}
            onChange={(e) => setDraft({ ...draft, emergencyContact: e.target.value })}
          />
        </div>
      )}
    </div>
  );
}
