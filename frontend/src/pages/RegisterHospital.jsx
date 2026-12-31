import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Building2, MapPin, AlertCircle } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import PublicShell from '../components/PublicShell.jsx';
import { authAPI } from '../api.js';

export default function RegisterHospital() {
  const navigate = useNavigate();
  const { setCurrentUser, clearUser } = useAuth();
  const [form, setForm] = useState({
    hospitalName: '',
    ceaRegistrationNumber: '',
    password: '',
    confirmPassword: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    contactPhone: '',
    contactEmail: ''
  });
  const [geo, setGeo] = useState({
    lat: null,
    lon: null,
    loading: false,
    permission: null // null = not asked, 'granted' | 'denied' | 'unsupported'
  });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setGeo((prev) => ({ ...prev, permission: 'unsupported' }));
    }
  }, []);

  const handleCaptureLocation = () => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported by your browser.');
      setGeo((prev) => ({ ...prev, permission: 'unsupported' }));
      return;
    }
    setGeo((prev) => ({ ...prev, loading: true }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          loading: false,
          permission: 'granted'
        });
      },
      () => {
        setGeo((prev) => ({ ...prev, loading: false, permission: 'denied' }));
        setError('Location permission not given. You can still register without coordinates, but nearby hospital search will not include this hospital.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleRetryLocation = () => {
    setGeo({ lat: null, lon: null, loading: false, permission: null });
    setError('');
    handleCaptureLocation();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }
    setSending(true);
    try {
      clearUser();
      const locationPayload = {
        address: form.address,
        city: form.city,
        state: form.state,
        pincode: form.pincode
      };
      // Only include geo coordinates when explicitly captured (never [0, 0])
      if (geo.lat !== null && geo.lon !== null) {
        locationPayload.geo = {
          type: 'Point',
          coordinates: [parseFloat(geo.lon), parseFloat(geo.lat)] // [longitude, latitude]
        };
      }
      const res = await authAPI.registerHospital({
        hospitalName: form.hospitalName,
        ceaRegistrationNumber: form.ceaRegistrationNumber,
        password: form.password,
        location: locationPayload,
        contact: {
          phone: form.contactPhone,
          email: form.contactEmail
        }
      });
      if (res.user) {
        setCurrentUser('hospital', res.user);
        const target = routeForRole(res.user.role || 'hospital');
        if (target) {
          navigate(target, { replace: true });
        } else {
          setError('Unable to determine your portal. Please contact support.');
          navigate('/login', { replace: true });
        }
      }
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSending(false);
    }
  };

  return (
    <PublicShell compact>
      <div className="max-w-xl mx-auto px-3 sm:px-6 py-10 sm:py-14">
        <div className="card p-6 sm:p-8 shadow-elevated">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-11 h-11 rounded-2xl bg-prana-50 border border-prana-200 text-prana-600 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-prana-900 leading-tight">Register Hospital</h2>
              <p className="text-sm text-ink-muted">Onboard your facility with CEA registration details</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="hospitalName">Hospital name *</label>
              <input
                id="hospitalName"
                className="input"
                placeholder="City General Hospital"
                value={form.hospitalName}
                onChange={(e) => update('hospitalName', e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label" htmlFor="ceaRegistrationNumber">CEA registration number *</label>
              <input
                id="ceaRegistrationNumber"
                className="input font-mono text-sm"
                placeholder="CEA-1001"
                value={form.ceaRegistrationNumber}
                onChange={(e) => update('ceaRegistrationNumber', e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="city">City *</label>
                <input
                  id="city"
                  className="input"
                  placeholder="Bengaluru"
                  value={form.city}
                  onChange={(e) => update('city', e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="state">State *</label>
                <input
                  id="state"
                  className="input"
                  placeholder="Karnataka"
                  value={form.state}
                  onChange={(e) => update('state', e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="address">Address</label>
                <input
                  id="address"
                  className="input"
                  placeholder="123 Main Road"
                  value={form.address}
                  onChange={(e) => update('address', e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="pincode">Pincode</label>
                <input
                  id="pincode"
                  className="input font-mono tabular-nums text-sm"
                  placeholder="560001"
                  value={form.pincode}
                  onChange={(e) => update('pincode', e.target.value.replace(/\D/g, ''))}
                  maxLength="6"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="contactPhone">Contact phone</label>
                <input
                  id="contactPhone"
                  className="input font-mono tabular-nums text-sm"
                  placeholder="08022223333"
                  value={form.contactPhone}
                  onChange={(e) => update('contactPhone', e.target.value.replace(/\D/g, ''))}
                />
              </div>
              <div>
                <label className="label" htmlFor="contactEmail">Contact email</label>
                <input
                  id="contactEmail"
                  className="input"
                  type="email"
                  placeholder="info@hospital.example"
                  value={form.contactEmail}
                  onChange={(e) => update('contactEmail', e.target.value)}
                />
              </div>
            </div>

            {/* Geolocation capture */}
            <div className="rounded-2xl bg-prana-mint border border-prana-border p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-prana-600 shrink-0" />
                <h3 className="font-display font-bold text-prana-900 text-sm">
                  Hospital Location (optional)
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCaptureLocation}
                disabled={sending || geo.loading}
                className="w-full btn-outline min-h-[42px] text-sm"
              >
                {geo.loading ? 'Capturing location…' : (
                  <><MapPin className="w-4 h-4 text-prana-600 shrink-0" /> Use my current location</>
                )}
              </button>

              {geo.permission === 'granted' && (
                <div className="alert-success text-xs space-y-0.5">
                  <p className="font-display font-bold">Location captured</p>
                  <p className="font-mono tabular-nums text-prana-700 break-all">
                    Lat: {geo.lat.toFixed(4)}, Lon: {geo.lon.toFixed(4)}{' '}
                    <span className="font-sans text-ink-subtle">(stored as [longitude, latitude])</span>
                  </p>
                </div>
              )}

              {geo.permission === 'denied' && (
                <div className="alert-warning text-xs flex flex-wrap items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span className="flex-1 min-w-0">
                    Location permission not given. Hospital will be registered without coordinates.
                    <button
                      type="button"
                      onClick={handleRetryLocation}
                      className="ml-2 font-display font-semibold underline"
                    >
                      Retry
                    </button>
                  </span>
                </div>
              )}

              {geo.permission === 'unsupported' && (
                <div className="p-3 rounded-xl bg-white border border-prana-border text-xs text-ink-muted flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>Geolocation is not supported by your browser.</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PasswordInput
                id="password"
                label="Password *"
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
              />

              <PasswordInput
                id="confirmPassword"
                label="Confirm password *"
                value={form.confirmPassword}
                onChange={(e) => update('confirmPassword', e.target.value)}
              />
            </div>

            <button type="submit" disabled={sending} className="btn-primary w-full min-h-[44px] mt-1">
              {sending ? 'Registering hospital…' : 'Register hospital'}
            </button>
          </form>

          {error && (
            <div className="mt-4 alert-error">
              {error}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-prana-border/80 space-y-2 text-center">
            <p className="text-sm text-ink-muted">
              Already registered?{' '}
              <Link to="/hospital/login" className="font-display font-semibold text-prana-600 hover:underline">
                Sign in
              </Link>
            </p>
            <p className="text-xs text-ink-subtle">
              Your 6-digit hospital ID is generated by the backend after registration.
            </p>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
