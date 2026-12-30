import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Stethoscope,
  Building2,
  Shield,
  RefreshCw,
  ArrowLeft,
  Download,
  Search
} from 'lucide-react';
import { recordsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MedicationTable } from '../components/MedicationList.jsx';
import EmergencySummaryCard from '../components/EmergencySummaryCard.jsx';
import { downloadVisitPdf } from '../utils/visitPdf.js';

export default function PatientRecords() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [diagnosisSearch, setDiagnosisSearch] = useState('');
  const [hospitalFilter, setHospitalFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadRecords();
  }, []);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const { records } = await recordsAPI.list();
      setRecords((records || []).filter((r) => r.patientId === user.patientId));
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

  const getHospitalLabel = (record) => {
    const hid = record.hospitalId || '—';
    return record.hospitalName ? `${record.hospitalName} (${hid})` : `Hospital ${hid}`;
  };

  const getDoctorLabel = (record) => {
    const did = record.doctorId || record.docId || '—';
    return record.doctorName ? `${record.doctorName} (${did})` : did;
  };

  const hospitals = useMemo(() => {
    const map = new Map();
    records.forEach((r) => {
      if (!r.hospitalId) return;
      if (!map.has(r.hospitalId)) {
        map.set(
          r.hospitalId,
          r.hospitalName ? `${r.hospitalName} (${r.hospitalId})` : `Hospital ${r.hospitalId}`
        );
      }
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = diagnosisSearch.trim().toLowerCase();
    return records.filter((r) => {
      if (hospitalFilter !== 'all' && r.hospitalId !== hospitalFilter) return false;
      if (statusFilter === 'draft' && !r.isDraft) return false;
      if (statusFilter === 'verified' && r.isDraft) return false;
      if (!q) return true;
      return (r.diagnosis || '').toLowerCase().includes(q);
    });
  }, [records, diagnosisSearch, hospitalFilter, statusFilter]);

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Medical Records</h2>
          <p className="text-slate-600 mt-1">
            Read-only chronological history of your clinical records.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/dashboard/patient')}
            className="btn-outline text-sm py-1.5 px-3"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to portal
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-outline text-sm py-1.5 px-3"
          >
            {refreshing ? 'Refreshing…' : <RefreshCw className="w-3.5 h-3.5 mr-1.5" />}
          </button>
        </div>
      </div>

      <EmergencySummaryCard patientId={user.patientId} />

      <div className="card p-4 grid sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input pl-9 text-sm"
            placeholder="Filter by diagnosis name..."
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
          <option value="verified">Verified Only</option>
          <option value="draft">Drafts Only</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {filteredRecords.map((r) => (
          <div key={r._id} className="card p-4 border-l-4 border-l-prana-500">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div>
                <h3 className="font-bold text-slate-900">{r.diagnosis || 'Untitled Record'}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <FileText className="w-3 h-3 flex-shrink-0" />
                  Recorded {new Date(r.visitDate || r.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadVisitPdf(r, user.patientId, {
                      doctorName: r.doctorName || '',
                      hospitalName: r.hospitalName || ''
                    })
                  }
                  className="btn-outline text-xs py-1 px-2.5 inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </button>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-prana-50 text-prana-700 border border-prana-100 text-xs font-semibold">
                  {r.isDraft ? 'Draft' : 'Verified'}
                </span>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4 text-sm text-slate-600 mb-3">
              <div className="flex items-center gap-1.5">
                <Stethoscope className="w-4 h-4 flex-shrink-0 text-slate-400" />
                <span className="font-medium">Doctor:</span> <span>{getDoctorLabel(r)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4 flex-shrink-0 text-slate-400" />
                <span className="font-medium">Hospital:</span> <span>{getHospitalLabel(r)}</span>
              </div>
            </div>

            {r.vitals && (
              <div className="mb-2">
                <label className="label text-xs uppercase">Vitals</label>
                <p className="text-sm text-slate-600">{r.vitals}</p>
              </div>
            )}
            {r.problems && (
              <div className="mb-2">
                <label className="label text-xs uppercase">Problems</label>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{r.problems}</p>
              </div>
            )}
            {(r.medicationList?.length > 0 || r.medications) && (
              <div className="mb-2">
                <label className="label text-xs uppercase">Medications</label>
                <MedicationTable medicationList={r.medicationList} legacyText={r.medications} />
              </div>
            )}
            {r.testsPerformed && (
              <div className="mb-2">
                <label className="label text-xs uppercase">Tests Performed</label>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{r.testsPerformed}</p>
              </div>
            )}
            {r.reportSummary && (
              <div className="mb-3">
                <label className="label text-xs uppercase">Report Summary</label>
                <p className="text-sm text-slate-600 whitespace-pre-wrap">{r.reportSummary}</p>
              </div>
            )}

            {(r.reportUploads?.length > 0 || r.tags?.length > 0) && (
              <div className="mt-3 space-y-2">
                {r.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {r.tags.map((tag, i) => (
                      <span key={i} className="px-2 py-1 rounded bg-slate-100 text-slate-600 text-xs">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
                {r.reportUploads?.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {r.reportUploads.map((att, i) => {
                      const url = typeof att === 'string' ? att : att?.url;
                      if (!url) return null;
                      const label =
                        typeof att === 'object' && att?.name ? att.name : `Report ${i + 1}`;
                      return (
                        <a
                          key={att?.publicId || url || i}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="block w-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 hover:border-prana-400"
                        >
                          <img src={url} alt={label} className="w-28 h-20 object-cover" />
                          <div className="px-2 py-1 text-[11px] text-slate-600 truncate">
                            {label}
                          </div>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {filteredRecords.length === 0 && (
          <div className="p-8 text-center text-slate-500">
            <Shield className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>{records.length === 0 ? 'No medical records found.' : 'No records match your diagnosis filter.'}</p>
          </div>
        )}
      </div>
    </div>
  );
}
