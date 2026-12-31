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
    <div className="rounded-2xl border border-rose-200/80 border-l-4 border-l-rose-500 bg-rose-50/55 shadow-card p-4 sm:p-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-prana-900 text-sm sm:text-base leading-snug">
              Allergy &amp; Emergency Summary
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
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
              className="btn-outline btn-sm min-h-[40px] self-start sm:self-auto"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit
            </button>
          ) : (
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="btn-primary btn-sm min-h-[40px]"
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
                aria-label="Cancel editing"
                className="btn-outline btn-sm min-h-[40px] px-3"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )
        )}
      </div>

      {error && (
        <p className="text-xs text-rose-800 bg-rose-100/70 border border-rose-200 rounded-xl px-3 py-2 mb-3">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-xs text-ink-muted">Loading emergency summary…</p>
      ) : readOnly || !editing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div className="rounded-xl bg-white/85 border border-rose-100 px-3.5 py-2.5 min-w-0">
            <span className="text-xs font-display font-medium text-rose-700/80 block mb-0.5">
              Blood Group
            </span>
            <span className="font-display font-bold text-prana-900 break-words">
              {summary.bloodGroup || 'Not set'}
            </span>
          </div>
          <div className="rounded-xl bg-white/85 border border-rose-100 px-3.5 py-2.5 min-w-0">
            <span className="text-xs font-display font-medium text-rose-700/80 block mb-0.5">
              Drug / Food Allergies
            </span>
            <span className="font-medium text-ink break-words">
              {summary.allergies || 'None recorded'}
            </span>
          </div>
          <div className="rounded-xl bg-white/85 border border-rose-100 px-3.5 py-2.5 min-w-0">
            <span className="text-xs font-display font-medium text-rose-700/80 block mb-0.5">
              Chronic Conditions
            </span>
            <span className="font-medium text-ink break-words">
              {summary.chronicConditions || 'None recorded'}
            </span>
          </div>
          <div className="rounded-xl bg-white/85 border border-rose-100 px-3.5 py-2.5 min-w-0">
            <span className="text-xs font-display font-medium text-rose-700/80 block mb-0.5">
              Emergency Contact
            </span>
            <span className="font-mono tabular-nums text-[13px] font-medium text-ink break-words">
              {summary.emergencyContact || 'Not set'}
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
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
