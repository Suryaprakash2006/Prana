import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Stethoscope, Building2, Shield, RefreshCw } from 'lucide-react';
import { recordsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function PatientRecords() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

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

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Medical Records & Prescriptions</h2>
          <p className="text-slate-600 mt-1">
            Read-only timeline of your clinical records and prescriptions.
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

      <div className="space-y-4">
        {records.map((r) => (
          <div key={r._id} className="card p-4 border-l-4 border-l-prana-500">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-bold text-slate-900">{r.diagnosis || 'Untitled Record'}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <FileText className="w-3 h-3 flex-shrink-0" />
                  Record created {new Date(r.createdAt).toLocaleDateString()}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-prana-50 text-prana-700 border border-prana-100 text-xs font-semibold">
                Verified
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-4 text-sm text-slate-600 mb-3">
              <div className="flex items-center gap-1.5">
                <Stethoscope className="w-4 h-4 flex-shrink-0 text-slate-400" />
                <span className="font-medium">Doctor ID:</span> <span>{r.docId}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4 flex-shrink-0 text-slate-400" />
                <span className="font-medium">Hospital ID:</span> <span>{r.hospitalId}</span>
              </div>
            </div>

            {r.vitals && (
              <div className="mb-2">
                <label className="label text-xs uppercase">Vitals</label>
                <p className="text-sm text-slate-600">{r.vitals}</p>
              </div>
            )}
            {r.notes && (
              <div className="mb-2">
                <label className="label text-xs uppercase">Clinical Notes</label>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{r.notes}</p>
              </div>
            )}
            {r.prescriptions && (
              <div className="mb-3">
                <label className="label text-xs uppercase">Prescription</label>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{r.prescriptions}</p>
              </div>
            )}

            {(r.tags && r.tags.length) || (r.attachments && r.attachments.length) ? (
              <div className="flex flex-wrap gap-2 mt-3">
                {(r.tags || []).map((tag, i) => (
                  <span key={i} className="px-2 py-1 rounded bg-slate-100 text-slate-600 text-xs">
                    #{tag}
                  </span>
                ))}
                {(r.attachments || []).map((att, i) => (
                  <span key={i} className="px-2 py-1 rounded bg-blue-50 text-blue-600 text-xs">
                    📎 {att}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        ))}
        {records.length === 0 && (
          <div className="p-8 text-center text-slate-500">
            <Shield className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>No medical records found.</p>
            <p className="text-xs mt-2">
              Records appear here when a verified doctor creates one for you
              and you have granted consent.
            </p>
          </div>
        )}
      </div>

      <div className="card bg-slate-50 border border-slate-200">
        <h3 className="font-bold text-slate-900 mb-2 text-sm uppercase">How It Works</h3>
        <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
          <li>Doctors create records only for patients who have granted consent.</li>
          <li>You can view records created by doctors you have authorized.</li>
          <li>Use <strong>Consent & Access Log</strong> to manage who can see your records.</li>
        </ul>
      </div>
    </div>
  );
}
