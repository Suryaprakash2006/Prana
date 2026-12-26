import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Building2, UserPlus } from 'lucide-react';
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
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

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
      const res = await authAPI.registerHospital({
        hospitalName: form.hospitalName,
        ceaRegistrationNumber: form.ceaRegistrationNumber,
        password: form.password,
        location: {
          address: form.address,
          city: form.city,
          state: form.state,
          pincode: form.pincode
        },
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
