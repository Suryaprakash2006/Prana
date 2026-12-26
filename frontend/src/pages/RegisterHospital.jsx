import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Building2, UserPlus, MapPin, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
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
      (err) => {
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
    <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="card">
        <div className="flex items-center gap-2 mb-6">
          <Building2 className="w-5 h-5 text-prana-600" />
          <h2 className="text-xl font-bold text-slate-900">Register Hospital</h2>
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
              className="input"
              placeholder="CEA-1001"
              value={form.ceaRegistrationNumber}
              onChange={(e) => update('ceaRegistrationNumber', e.target.value)}
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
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

          <div className="grid sm:grid-cols-2 gap-4">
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
                className="input"
                placeholder="560001"
                value={form.pincode}
                onChange={(e) => update('pincode', e.target.value.replace(/\D/g, ''))}
                maxLength="6"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="contactPhone">Contact phone</label>
              <input
                id="contactPhone"
                className="input"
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
          <div className="card bg-slate-50 border border-slate-200 p-4">
            <div className="flex items-center gap-3 mb-3">
              <MapPin className="w-5 h-5 text-prana-600" />
              <h3 className="font-bold text-slate-900 text-sm">Hospital Location (optional)</h3>
            </div>
            <button
              onClick={handleCaptureLocation}
              disabled={sending || geo.loading}
              className="w-full btn-outline py-2.5 text-sm"
            >
              {geo.loading ? 'Capturing location…' : (
                <><MapPin className="w-3.5 h-3.5 mr-2" /> Use my current location</>
              )}
            </button>

            {geo.permission === 'granted' && (
              <div className="mt-2 p-2 rounded-lg bg-prana-50 border border-prana-100 text-sm text-slate-700">
                <p className="font-medium mb-1">Location captured</p>
                <p className="text-xs text-slate-600">
                  Lat: {geo.lat.toFixed(4)}, Lon: {geo.lon.toFixed(4)}
                  <span className="text-xs text-slate-400 ml-2">(stored as [longitude, latitude])</span>
                </p>
              </div>
            )}

            {geo.permission === 'denied' && (
              <div className="mt-2 p-2 rounded-lg bg-amber-50 border border-amber-100 text-sm text-amber-700">
                <AlertCircle className="w-4 h-4 mr-2" />
                Location permission not given. Hospital will be registered without coordinates.
                <button
                  onClick={handleRetryLocation}
                  className="ml-3 text-xs text-amber-600 underline"
                >
                  Retry
                </button>
              </div>
            )}

            {geo.permission === 'unsupported' && (
              <div className="mt-2 p-2 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-600">
                <AlertCircle className="w-4 h-4 mr-2" />
                Geolocation is not supported by your browser.
              </div>
            )}
          </div>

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

          <button type="submit" disabled={sending} className="btn-primary w-full">
            {sending ? 'Registering hospital…' : 'Register hospital'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
            {error}
          </div>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/hospital/login" className="font-medium text-prana-600 hover:underline">
            Sign in
          </Link>
        </p>

        <p className="mt-3 text-center text-xs text-slate-400">
          Your 6-digit hospital ID is generated by the backend after registration.
        </p>
      </div>
    </div>
  );
}
