import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search, ArrowLeft, Building2, AlertCircle, RefreshCw } from 'lucide-react';
import { nearbyAPI } from '../api.js';

export default function NearbyHospitals() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [permission, setPermission] = useState(null); // null = not asked, 'granted' | 'denied' | 'unsupported'
  const [center, setCenter] = useState(null);
  const [radiusKm, setRadiusKm] = useState(10);

  const fetchNearby = (lat, lon) => {
    setLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCenter({ lat: latitude, lon: longitude });
        setPermission('granted');
        try {
          const { hospitals } = await nearbyAPI.findNearbyHospitals(latitude, longitude, radiusKm);
          setHospitals(hospitals);
        } catch (err) {
          setError(err.message || 'Failed to find nearby hospitals');
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setPermission('denied');
        setError('Permissions are not given');
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Auto-request geolocation on mount
  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setPermission('unsupported');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCenter({ lat: latitude, lon: longitude });
        setPermission('granted');
        try {
          const { hospitals } = await nearbyAPI.findNearbyHospitals(latitude, longitude, radiusKm);
          setHospitals(hospitals);
        } catch (err) {
          setError(err.message || 'Failed to find nearby hospitals');
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setPermission('denied');
        setError('Permissions are not given');
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  const handleFindNearby = () => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported by your browser.');
      setPermission('unsupported');
      return;
    }
    // Re-run the same auto-fetch logic
    setLoading(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCenter({ lat: latitude, lon: longitude });
        setPermission('granted');
        try {
          const { hospitals } = await nearbyAPI.findNearbyHospitals(latitude, longitude, radiusKm);
          setHospitals(hospitals);
        } catch (err) {
          setError(err.message || 'Failed to find nearby hospitals');
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setPermission('denied');
        setError('Permissions are not given');
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleRetry = () => {
    setError('');
    setPermission(null);
    setHospitals([]);
    setCenter(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Nearby Hospitals</h2>
          <p className="text-slate-600 mt-1">
            Discover PRANA-verified hospitals near your location.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/patient')}
          className="btn-outline text-sm py-1.5 px-3"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to portal
        </button>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={handleFindNearby}
            disabled={loading || permission === 'granted'}
            className="flex-1 btn-primary py-2.5"
          >
            {loading ? 'Locating…' : (
              <><MapPin className="w-4 h-4 mr-2" /> Find Nearby Hospitals</>
            )}
          </button>
          {permission === 'denied' && (
            <button onClick={handleRetry} className="btn-outline text-sm py-2.5 px-4">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
            </button>
          )}
        </div>

        {permission === 'denied' && (
          <div className="p-4 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700 mb-4">
            <AlertCircle className="w-4 h-4 mr-2" />
            <strong>Permissions are not given</strong> — Location access was denied.
            Enable location permission in your browser to use nearby hospital lookup.
          </div>
        )}

        {permission === 'unsupported' && (
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-600 mb-4">
            <AlertCircle className="w-4 h-4 mr-2" />
            Geolocation is not supported by your browser.
          </div>
        )}

        {center && (
          <div className="mb-4 p-3 rounded-lg bg-prana-50 border border-prana-100 text-sm text-slate-700">
            <p className="font-medium mb-1">Your location</p>
            <p className="text-sm text-slate-600">
              {center.lat.toFixed(4)}° N, {center.lon.toFixed(4)}° E
              <span className="text-xs text-slate-400 ml-2">• Radius: {radiusKm} km</span>
            </p>
          </div>
        )}

        {radiusKm !== 10 && center && (
          <div className="mb-4">
            <label className="label text-xs">Search radius (km)</label>
            <input
              type="range"
              min="1"
              max="50"
              step="1"
              value={radiusKm}
              onChange={(e) => setRadiusKm(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-prana-600"
            />
          </div>
        )}

        {error && !permission && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      <div className="space-y-3">
        {loading && <p className="text-slate-500 text-center">Finding nearby hospitals…</p>}

        {!loading && hospitals.length === 0 && center && (
          <div className="p-8 text-center text-slate-500">
            <Building2 className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>No PRANA-verified hospitals found within {radiusKm} km.</p>
          </div>
        )}

        {hospitals.map((h) => (
          <div key={h.hospitalId} className="card p-4 border-l-2 border-l-prana-500">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-bold text-slate-900">{h.hospitalName}</h3>
                <p className="text-sm text-slate-600">{h.ceaRegistrationNumber}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-prana-50 text-prana-700 border border-prana-100 text-xs font-semibold">
                Verified
              </span>
            </div>
            <p className="text-sm text-slate-600 mb-2">
              {h.location?.city}, {h.location?.state} • {h.location?.pincode || ''}
            </p>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <span className="text-slate-400">🆔</span> Hospital ID: {h.hospitalId}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
