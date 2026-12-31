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
    <div className="space-y-5 sm:space-y-6">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">Medical Records</h2>
          <p className="page-subtitle">
            Click any visit to expand full clinical notes, medications, and reports.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button
            onClick={() => navigate('/dashboard/patient')}
            className="btn-outline btn-sm min-h-[40px]"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> Back to portal
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label="Refresh records"
            className="btn-outline btn-sm min-h-[40px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      <EmergencySummaryCard patientId={user.patientId} />

      <div className="card p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              className="input pl-10 text-sm"
              placeholder="Search diagnosis, doctor, or hospital..."
              value={diagnosisSearch}
              onChange={(e) => {
                setDiagnosisSearch(e.target.value);
                setShowAll(false);
              }}
            />
          </div>
          <select
            className="input text-sm"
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
            className="input text-sm"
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

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1 text-xs text-ink-muted">
          <div className="flex items-center gap-2 flex-wrap">
            <span>
              Showing <strong className="text-prana-900 tabular-nums">{visibleRecords.length}</strong> of{' '}
              <strong className="text-prana-900 tabular-nums">{filteredRecords.length}</strong>
              {hasActiveFilters ? ` (${records.length} total)` : ''}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-prana-700 font-display font-semibold hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
              className="btn-outline btn-sm min-h-[36px]"
            >
              <ArrowUpDown className="w-3.5 h-3.5 shrink-0" />
              {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
            </button>
            {visibleRecords.length > 0 && (
              <div className="flex items-center gap-2 pl-1">
                <button
                  type="button"
                  onClick={expandAllVisible}
                  className="text-prana-800 hover:text-prana-600 font-display font-semibold min-h-[36px] px-1"
                >
                  Expand all
                </button>
                <span className="text-prana-border" aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="text-ink-muted hover:text-prana-900 font-display font-medium min-h-[36px] px-1"
                >
                  Collapse all
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {visibleRecords.map((r) => {
          const isOpen = expandedIds.has(r._id);
          const medCount = Array.isArray(r.medicationList) ? r.medicationList.length : 0;
          const uploadCount = Array.isArray(r.reportUploads) ? r.reportUploads.length : 0;

          return (
            <div
              key={r._id}
              className={`rounded-2xl border border-prana-border shadow-card bg-white border-l-4 ${
                r.isDraft ? 'border-l-prana-gold' : 'border-l-prana-500'
              } overflow-hidden min-w-0`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleExpand(r._id)}
                  className="flex items-start gap-2.5 text-left min-w-0 flex-1 group focus-outline rounded-lg"
                  aria-expanded={isOpen}
                >
                  <span className="w-7 h-7 rounded-lg bg-prana-mint text-prana-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-prana-100 transition-colors">
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-bold text-prana-900 text-sm sm:text-base break-words group-hover:text-prana-700">
                        {r.diagnosis || 'Untitled Record'}
                      </h3>
                      <span className={r.isDraft ? 'badge-pending' : 'badge-verified'}>
                        {r.isDraft ? 'Draft' : 'Verified'}
                      </span>
                    </div>
                    <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-xs text-ink-muted mt-1.5">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <FileText className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                        {new Date(r.visitDate || r.createdAt).toLocaleDateString()}
                      </span>
                      <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
                        <Stethoscope className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                        <span className="truncate">{getDoctorLabel(r)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
                        <Building2 className="w-3.5 h-3.5 text-prana-600 shrink-0" />
                        <span className="truncate">{getHospitalLabel(r)}</span>
                      </span>
                      {medCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-prana-800 font-medium">
                          <Pill className="w-3.5 h-3.5 shrink-0" />
                          {medCount} med{medCount === 1 ? '' : 's'}
                        </span>
                      )}
                      {uploadCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-prana-800 font-medium">
                          <Paperclip className="w-3.5 h-3.5 shrink-0" />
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
                  className="btn-outline btn-sm min-h-[40px] self-end sm:self-center shrink-0"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" /> PDF
                </button>
              </div>

              {isOpen && (
                <div className="px-4 sm:px-5 pb-5 pt-4 border-t border-prana-border/80 bg-prana-25 space-y-4">
                  {r.vitals && (
                    <div>
                      <label className="text-xs font-display font-semibold text-prana-800 block mb-1">
                        Vitals
                      </label>
                      <p className="text-sm text-ink leading-relaxed">{r.vitals}</p>
                    </div>
                  )}
                  {r.problems && (
                    <div>
                      <label className="text-xs font-display font-semibold text-prana-800 block mb-1">
                        Problems
                      </label>
                      <p className="text-sm text-ink-muted whitespace-pre-wrap leading-relaxed">
                        {r.problems}
                      </p>
                    </div>
                  )}
                  {(r.medicationList?.length > 0 || r.medications) && (
                    <div>
                      <label className="text-xs font-display font-semibold text-prana-800 block mb-1">
                        Medications
                      </label>
                      <MedicationTable medicationList={r.medicationList} legacyText={r.medications} />
                    </div>
                  )}
                  {r.testsPerformed && (
                    <div>
                      <label className="text-xs font-display font-semibold text-prana-800 block mb-1">
                        Tests Performed
                      </label>
                      <p className="text-sm text-ink-muted whitespace-pre-wrap leading-relaxed">
                        {r.testsPerformed}
                      </p>
                    </div>
                  )}
                  {r.reportSummary && (
                    <div>
                      <label className="text-xs font-display font-semibold text-prana-800 block mb-1">
                        Report Summary
                      </label>
                      <p className="text-sm text-ink-muted whitespace-pre-wrap leading-relaxed">
                        {r.reportSummary}
                      </p>
                    </div>
                  )}

                  {(r.reportUploads?.length > 0 || r.tags?.length > 0) && (
                    <div className="space-y-3 pt-1">
                      {r.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {r.tags.map((tag, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-full bg-prana-sage text-prana-800 text-xs font-medium"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {r.reportUploads?.length > 0 && (
                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3">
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
                                className="block sm:w-32 rounded-xl overflow-hidden border border-prana-border bg-white hover:border-prana-400 transition-colors shadow-card"
                              >
                                <img src={url} alt={label} className="w-full sm:w-32 h-24 sm:h-20 object-cover" />
                                <div className="px-2 py-1.5 text-[11px] text-ink-muted truncate">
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
          <div className="card p-10 text-center text-ink-muted">
            <span className="w-12 h-12 rounded-2xl bg-prana-mint text-prana-400 flex items-center justify-center mx-auto mb-3">
              <Shield className="w-6 h-6" />
            </span>
            <p className="text-sm">
              {records.length === 0
                ? 'No medical records found.'
                : 'No records match your current filters.'}
            </p>
          </div>
        )}
      </div>

      {filteredRecords.length > PAGE_SIZE && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="btn-outline btn-sm min-h-[40px] px-5"
          >
            {showAll ? 'Show less' : `Show all (${filteredRecords.length})`}
          </button>
        </div>
      )}
    </div>
  );
}
