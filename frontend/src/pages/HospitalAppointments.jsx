import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Building2, Stethoscope, RefreshCw, ArrowLeft } from 'lucide-react';
import { appointmentsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const statusColor = {
  requested: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  confirmed: 'bg-prana-50 text-prana-700 border-prana-100',
  completed: 'bg-green-50 text-green-700 border-green-100',
  cancelled: 'bg-red-50 text-red-700 border-red-100'
};

export default function HospitalAppointments() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const { appointments } = await appointmentsAPI.list();
      setAppointments(appointments.filter((a) => a.hospitalId === user.hospitalId));
    } catch (err) {
      setError(err.message || 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadAppointments();
    setRefreshing(false);
  };

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Appointment Oversight</h2>
          <p className="text-slate-600 mt-1">
            All appointments at hospital {user.hospitalId}.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/hospital')}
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

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {appointments.map((a) => (
          <div key={a._id} className="card p-4 border-l-4 border-l-slate-400">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-bold text-slate-900">Patient {a.patientId}</h3>
                <p className="text-sm text-slate-600">Doctor: {a.docId}</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColor[a.status] || statusColor.requested}`}>
                {a.status}
              </span>
            </div>
            <div className="space-y-2 text-sm text-slate-600">
              <p className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 flex-shrink-0" />
                <span>{new Date(a.scheduledSlot).toLocaleString()}</span>
              </p>
            </div>
          </div>
        ))}
        {appointments.length === 0 && (
          <div className="col-span-full p-8 text-center text-slate-500">
            <Calendar className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>No appointments at this hospital.</p>
          </div>
        )}
      </div>
    </div>
  );
}
