import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Stethoscope, Building2, RefreshCw } from 'lucide-react';
import { appointmentsAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const statusColor = {
  requested: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  confirmed: 'bg-prana-50 text-prana-700 border-prana-100',
  completed: 'bg-green-50 text-green-700 border-green-100',
  cancelled: 'bg-red-50 text-red-700 border-red-100'
};

export default function DoctorAppointments() {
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
      setAppointments(appointments);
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

  const handleStatusChange = async (id, status) => {
    try {
      await appointmentsAPI.updateStatus(id, status);
      await loadAppointments();
    } catch (err) {
      setError(err.message || 'Failed to update appointment');
    }
  };

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Appointment Queue</h2>
          <p className="text-slate-600 mt-1">
            Today's and upcoming appointments for doctor {user.docId}.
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

      <div className="space-y-3">
        {appointments.map((a) => {
          const isMine = a.docId === user.docId;
          if (!isMine) return null;
          return (
            <div key={a._id} className="card p-4 border-l-4 border-l-slate-400">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-bold text-slate-900">Patient {a.patientId}</h3>
                  <p className="text-sm text-slate-600">
                    {new Date(a.scheduledSlot).toLocaleString()}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColor[a.status] || statusColor.requested}`}>
                  {a.status}
                </span>
              </div>
              <div className="space-y-2 text-sm text-slate-600">
                <p className="flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 flex-shrink-0" />
                  <span>Hospital: {a.hospitalId}</span>
                </p>
                <div className="flex gap-2">
                  {a.status === 'requested' && (
                    <button
                      onClick={() => handleStatusChange(a._id, 'confirmed')}
                      className="btn-prana text-sm py-1.5 px-3"
                    >
                      Confirm
                    </button>
                  )}
                  {(a.status === 'requested' || a.status === 'confirmed') && (
                    <button
                      onClick={() => handleStatusChange(a._id, 'completed')}
                      className="btn-success text-sm py-1.5 px-3"
                    >
                      Complete
                    </button>
                  )}
                  <button
                    onClick={() => handleStatusChange(a._id, 'cancelled')}
                    className="btn-danger text-sm py-1.5 px-3"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {appointments.filter((a) => a.docId === user.docId).length === 0 && (
          <div className="p-8 text-center text-slate-500">
            <Calendar className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>No appointments for this doctor.</p>
          </div>
        )}
      </div>
    </div>
  );
}
