import { Plus, Trash2 } from 'lucide-react';

export function MedicationEditor({ items = [], onChange }) {
  const addRow = () =>
    onChange([...items, { name: '', dosage: '', frequency: '', duration: '' }]);

  const updateRow = (index, field, value) => {
    const next = items.map((row, i) =>
      i === index ? { ...row, [field]: value } : row
    );
    onChange(next);
  };

  const removeRow = (index) =>
    onChange(items.filter((_, i) => i !== index));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="label mb-0 text-sm">Medications</label>
        <button
          type="button"
          onClick={addRow}
          className="btn-outline btn-sm min-h-[40px]"
        >
          <Plus className="w-3.5 h-3.5" /> Add Medication
        </button>
      </div>

      {items.length === 0 && (
        <p className="text-xs text-ink-subtle bg-prana-mint border border-dashed border-prana-border rounded-xl px-3.5 py-3">
          No structured medications added yet.
        </p>
      )}

      <div className="space-y-2.5">
        {items.map((row, i) => (
          <div
            key={i}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2 items-center p-2.5 lg:p-0 rounded-xl border border-prana-border bg-prana-25 lg:border-0 lg:bg-transparent"
          >
            <input
              className="input sm:col-span-2 lg:col-span-4 text-sm"
              placeholder="Medicine name (e.g. Amlodipine)"
              value={row.name}
              onChange={(e) => updateRow(i, 'name', e.target.value)}
            />
            <input
              className="input lg:col-span-2 text-sm"
              placeholder="Dosage (5 mg)"
              value={row.dosage}
              onChange={(e) => updateRow(i, 'dosage', e.target.value)}
            />
            <input
              className="input lg:col-span-3 text-sm"
              placeholder="Frequency (1-0-1)"
              value={row.frequency}
              onChange={(e) => updateRow(i, 'frequency', e.target.value)}
            />
            <input
              className="input lg:col-span-2 text-sm"
              placeholder="Duration (14 days)"
              value={row.duration}
              onChange={(e) => updateRow(i, 'duration', e.target.value)}
            />
            <button
              type="button"
              onClick={() => removeRow(i)}
              className="sm:col-span-2 lg:col-span-1 min-h-[40px] px-3 text-rose-600 hover:bg-rose-50 rounded-xl flex items-center justify-center gap-1.5 text-xs font-display font-medium transition-colors"
              title="Remove"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span className="lg:hidden">Remove</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MedicationTable({ medicationList, legacyText }) {
  if (medicationList && medicationList.length > 0) {
    return (
      <div className="overflow-x-auto border border-prana-border rounded-xl bg-white my-1.5">
        <table className="w-full min-w-[440px] text-sm text-left">
          <thead className="bg-prana-sage/70 text-xs font-display font-semibold text-prana-900">
            <tr>
              <th className="px-3.5 py-2.5">Medication</th>
              <th className="px-3.5 py-2.5">Dosage</th>
              <th className="px-3.5 py-2.5">Frequency</th>
              <th className="px-3.5 py-2.5">Duration</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-prana-border/70">
            {medicationList.map((m, i) => (
              <tr key={i} className="hover:bg-prana-mint/60 transition-colors">
                <td className="px-3.5 py-2.5 font-semibold text-prana-900">{m.name}</td>
                <td className="px-3.5 py-2.5 text-ink-muted tabular-nums">{m.dosage || '—'}</td>
                <td className="px-3.5 py-2.5 text-ink-muted font-mono text-xs">{m.frequency || '—'}</td>
                <td className="px-3.5 py-2.5 text-ink-muted tabular-nums">{m.duration || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (legacyText) {
    return <p className="text-sm text-ink-muted whitespace-pre-wrap leading-relaxed">{legacyText}</p>;
  }
  return null;
}
