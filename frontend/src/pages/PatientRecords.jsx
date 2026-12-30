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
  Search,
  ChevronDown,
  ChevronRight,
  ArrowUpDown,
  Paperclip,
  Pill
} from 'lucide-react';
import { recordsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { MedicationTable } from '../components/MedicationList.jsx';
import EmergencySummaryCard from '../components/EmergencySummaryCard.jsx';
import { downloadVisitPdf } from '../utils/visitPdf.js';

const PAGE_SIZE = 8;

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
  const [sortOrder, setSortOrder] = useState('newest'); // newest | oldest
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [showAll, setShowAll] = useState(false);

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
    const list = records.filter((r) => {
      if (hospitalFilter !== 'all' && r.hospitalId !== hospitalFilter) return false;
      if (statusFilter === 'draft' && !r.isDraft) return false;
      if (statusFilter === 'verified' && r.isDraft) return false;
      if (!q) return true;
      const hay = `${r.diagnosis || ''} ${r.doctorName || ''} ${r.hospitalName || ''}`.toLowerCase();
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      const ta = new Date(a.visitDate || a.createdAt || 0).getTime();
      const tb = new Date(b.visitDate || b.createdAt || 0).getTime();
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });
  }, [records, diagnosisSearch, hospitalFilter, statusFilter, sortOrder]);

  const visibleRecords = showAll ? filteredRecords : filteredRecords.slice(0, PAGE_SIZE);

  const hasActiveFilters =
    diagnosisSearch.trim() !== '' || hospitalFilter !== 'all' || statusFilter !== 'all';

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAllVisible = () => {
    setExpandedIds(new Set(visibleRecords.map((r) => r._id)));
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  const clearFilters = () => {
    setDiagnosisSearch('');
    setHospitalFilter('all');
    setStatusFilter('all');
    setShowAll(false);
  };

  if (loading) return null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Medical Records</h2>
          <p className="text-slate-600 mt-1">
            Click any visit to expand full clinical notes, medications, and reports.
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

      <div className="card p-3.5 space-y-3">
        <div className="grid sm:grid-cols-4 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="input pl-9 text-sm py-1.5"
              placeholder="Search diagnosis, doctor, or hospital..."
              value={diagnosisSearch}
              onChange={(e) => {
                setDiagnosisSearch(e.target.value);
                setShowAll(false);
              }}
            />
          </div>
          <select
            className="input text-sm py-1.5"
            value={hospitalFilter}
            onChange={(e) => {
              setHospitalFilter(e.target.value);
              setShowAll(false);
            }}
          >
            <option value="all">All Hospitals</option>
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>{h.label}</option>
            ))}
          </select>
          <select
            className="input text-sm py-1.5"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setShowAll(false);
            }}
          >
            <option value="all">All Records</option>
            <option value="verified">Verified Only</option>
            <option value="draft">Drafts Only</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="text-slate-800">{visibleRecords.length}</strong> of{' '}
              <strong className="text-slate-800">{filteredRecords.length}</strong>
              {hasActiveFilters ? ` (${records.length} total)` : ''}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-prana-700 font-semibold hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
              className="btn-outline text-xs py-1 px-2.5 inline-flex items-center gap-1"
            >
              <ArrowUpDown className="w-3 h-3" />
              {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
            </button>
            {visibleRecords.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={expandAllVisible}
                  className="text-slate-600 hover:text-slate-900 font-medium"
                >
                  Expand all
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="text-slate-600 hover:text-slate-900 font-medium"
                >
                  Collapse all
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-2.5">
        {visibleRecords.map((r) => {
          const isOpen = expandedIds.has(r._id);
          const medCount = Array.isArray(r.medicationList) ? r.medicationList.length : 0;
          const uploadCount = Array.isArray(r.reportUploads) ? r.reportUploads.length : 0;

          return (
            <div
              key={r._id}
              className="rounded-xl border border-slate-200 bg-white border-l-4 border-l-prana-500 overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleExpand(r._id)}
                  className="flex items-start gap-2.5 text-left min-w-0 flex-1 group"
                  aria-expanded={isOpen}
                >
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-slate-500 mt-1 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-500 mt-1 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate group-hover:text-prana-700">
                        {r.diagnosis || 'Untitled Record'}
                      </h3>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-prana-50 text-prana-700 border border-prana-100 text-[11px] font-semibold">
                        {r.isDraft ? 'Draft' : 'Verified'}
                      </span>
                    </div>
                    <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-xs text-slate-500 mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        {new Date(r.visitDate || r.createdAt).toLocaleDateString()}
                      </span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <Stethoscope className="w-3 h-3" />
                        {getDoctorLabel(r)}
                      </span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <Building2 className="w-3 h-3" />
                        {getHospitalLabel(r)}
                      </span>
                      {medCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <Pill className="w-3 h-3" />
                          {medCount} med{medCount === 1 ? '' : 's'}
                        </span>
                      )}
                      {uploadCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <Paperclip className="w-3 h-3" />
                          {uploadCount} file{uploadCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    downloadVisitPdf(r, user.patientId, {
                      doctorName: r.doctorName || '',
                      hospitalName: r.hospitalName || ''
                    })
                  }
                  className="btn-outline text-xs py-1 px-2.5 inline-flex items-center gap-1 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </button>
              </div>

              {isOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-slate-100 bg-slate-50/40 space-y-3">
                  {r.vitals && (
                    <div>
                      <label className="label text-xs uppercase">Vitals</label>
                      <p className="text-sm text-slate-700">{r.vitals}</p>
                    </div>
                  )}
                  {r.problems && (
                    <div>
                      <label className="label text-xs uppercase">Problems</label>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{r.problems}</p>
                    </div>
                  )}
                  {(r.medicationList?.length > 0 || r.medications) && (
                    <div>
                      <label className="label text-xs uppercase">Medications</label>
                      <MedicationTable medicationList={r.medicationList} legacyText={r.medications} />
                    </div>
                  )}
                  {r.testsPerformed && (
                    <div>
                      <label className="label text-xs uppercase">Tests Performed</label>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{r.testsPerformed}</p>
                    </div>
                  )}
                  {r.reportSummary && (
                    <div>
                      <label className="label text-xs uppercase">Report Summary</label>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{r.reportSummary}</p>
                    </div>
                  )}

                  {(r.reportUploads?.length > 0 || r.tags?.length > 0) && (
                    <div className="space-y-2">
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
                                className="block w-28 rounded-lg overflow-hidden border border-slate-200 bg-white hover:border-prana-400"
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
              )}
            </div>
          );
        })}

        {filteredRecords.length === 0 && (
          <div className="p-8 text-center text-slate-500">
            <Shield className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>
              {records.length === 0
                ? 'No medical records found.'
                : 'No records match your current filters.'}
            </p>
          </div>
        )}
      </div>

      {filteredRecords.length > PAGE_SIZE && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="btn-outline text-xs py-1.5 px-4"
          >
            {showAll ? 'Show less' : `Show all (${filteredRecords.length})`}
          </button>
        </div>
      )}
    </div>
  );
}
