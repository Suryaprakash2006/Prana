import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ArrowLeft, Building2, AlertCircle, RefreshCw, KeyRound } from 'lucide-react';
import { nearbyAPI } from '../api.js';

export default function NearbyHospitals() {
  const navigate = useNavigate();
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [permission, setPermission] = useState(null); // null = not asked, 'granted' | 'denied' | 'unsupported'
  const [center, setCenter] = useState(null);
  const [radiusKm, setRadiusKm] = useState(10);

  /** Single geolocation + API fetch flow. Used by both mount auto-fetch and manual retry. */
  const fetchNearby = () => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported by your browser.');
      setPermission('unsupported');
      return;
    }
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
      () => {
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
    fetchNearby();
  }, []);

  const handleFindNearby = () => {
    fetchNearby();
  };

  const handleRetry = () => {
    setError('');
    setPermission(null);
    setHospitals([]);
    setCenter(null);
    fetchNearby();
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">Nearby Hospitals</h2>
          <p className="page-subtitle">
            Discover PRANA-verified hospitals near your location.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard/patient')}
          className="btn-outline btn-sm min-h-[40px] self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> Back to portal
        </button>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            onClick={handleFindNearby}
            disabled={loading || permission === 'granted'}
            className="flex-1 btn-primary min-h-[44px]"
          >
            {loading ? 'Locating…' : (
              <><MapPin className="w-4 h-4 shrink-0" /> Find Nearby Hospitals</>
            )}
          </button>
          {permission === 'denied' && (
            <button onClick={handleRetry} className="btn-outline min-h-[44px] px-5">
              <RefreshCw className="w-4 h-4 shrink-0" /> Retry
            </button>
          )}
        </div>

        {permission === 'denied' && (
          <div className="alert-error flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              <strong>Permissions are not given</strong> — Location access was denied.
              Enable location permission in your browser to use nearby hospital lookup.
            </span>
          </div>
        )}

        {permission === 'unsupported' && (
          <div className="p-3.5 rounded-xl bg-prana-mint border border-prana-border text-sm text-ink-muted flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>Geolocation is not supported by your browser.</span>
          </div>
        )}

        {center && (
          <div className="alert-success">
            <p className="font-display font-bold text-sm mb-0.5">Your location</p>
            <p className="font-mono tabular-nums text-xs sm:text-sm text-prana-700 break-words">
              {center.lat.toFixed(4)}° N, {center.lon.toFixed(4)}° E
              <span className="font-sans text-xs text-ink-subtle ml-2">• Radius: {radiusKm} km</span>
            </p>
          </div>
        )}

        {radiusKm !== 10 && center && (
          <div className="pt-1">
            <label className="label text-xs">Search radius (km)</label>
            <input
              type="range"
              min="1"
              max="50"
              step="1"
              value={radiusKm}
              onChange={(e) => setRadiusKm(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-prana-sage rounded-lg appearance-none cursor-pointer accent-prana-600"
            />
          </div>
        )}

        {error && !permission && (
          <div className="alert-error">
            {error}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading && (
          <div className="md:col-span-2 p-8 text-center text-sm text-ink-muted">
            Finding nearby hospitals…
          </div>
        )}

        {!loading && hospitals.length === 0 && center && (
          <div className="card md:col-span-2 p-10 text-center text-ink-muted">
            <span className="w-12 h-12 rounded-2xl bg-prana-mint text-prana-400 flex items-center justify-center mx-auto mb-3">
              <Building2 className="w-6 h-6" />
            </span>
            <p className="text-sm">No PRANA-verified hospitals found within {radiusKm} km.</p>
          </div>
        )}

        {hospitals.map((h) => (
          <div key={h.hospitalId} className="card border-l-4 border-l-prana-500 space-y-2.5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <h3 className="font-display font-bold text-prana-900 text-base break-words">
                  {h.hospitalName}
                </h3>
                <p className="text-xs font-mono text-ink-muted mt-0.5 break-all">
                  {h.ceaRegistrationNumber}
                </p>
              </div>
              <span className="badge-verified shrink-0">Verified</span>
            </div>
            <p className="text-sm text-ink-muted">
              {h.location?.city}, {h.location?.state}{' '}
              <span className="font-mono tabular-nums text-xs">{h.location?.pincode || ''}</span>
            </p>
            <p className="text-xs text-ink-subtle flex items-center gap-1.5 font-mono tabular-nums">
              <KeyRound className="w-3.5 h-3.5 text-prana-600 shrink-0" />
              Hospital ID: {h.hospitalId}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
