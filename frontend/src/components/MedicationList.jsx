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
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="label text-xs uppercase">Medications</label>
        <button
          type="button"
          onClick={addRow}
          className="btn-outline text-xs py-1 px-2.5 inline-flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Add Medication
        </button>
      </div>

      {items.length === 0 && (
        <p className="text-xs text-slate-500 italic">No structured medications added yet.</p>
      )}

      {items.map((row, i) => (
        <div key={i} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
          <input
            className="input md:col-span-4 text-sm"
            placeholder="Medicine name (e.g. Amlodipine)"
            value={row.name}
            onChange={(e) => updateRow(i, 'name', e.target.value)}
          />
          <input
            className="input md:col-span-2 text-sm"
            placeholder="Dosage (5 mg)"
            value={row.dosage}
            onChange={(e) => updateRow(i, 'dosage', e.target.value)}
          />
          <input
            className="input md:col-span-3 text-sm"
            placeholder="Frequency (1-0-1)"
            value={row.frequency}
            onChange={(e) => updateRow(i, 'frequency', e.target.value)}
          />
          <input
            className="input md:col-span-2 text-sm"
            placeholder="Duration (14 days)"
            value={row.duration}
            onChange={(e) => updateRow(i, 'duration', e.target.value)}
          />
          <button
            type="button"
            onClick={() => removeRow(i)}
            className="md:col-span-1 p-2 text-red-600 hover:bg-red-50 rounded-lg flex justify-center"
            title="Remove"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function MedicationTable({ medicationList, legacyText }) {
  if (medicationList && medicationList.length > 0) {
    return (
      <div className="overflow-x-auto border border-slate-200 rounded-lg my-1">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-3 py-2">Medication</th>
              <th className="px-3 py-2">Dosage</th>
              <th className="px-3 py-2">Frequency</th>
              <th className="px-3 py-2">Duration</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {medicationList.map((m, i) => (
              <tr key={i}>
                <td className="px-3 py-2 font-medium text-slate-900">{m.name}</td>
                <td className="px-3 py-2 text-slate-600">{m.dosage || '—'}</td>
                <td className="px-3 py-2 text-slate-600">{m.frequency || '—'}</td>
                <td className="px-3 py-2 text-slate-600">{m.duration || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (legacyText) {
    return <p className="text-sm text-slate-600 whitespace-pre-wrap">{legacyText}</p>;
  }
  return null;
}