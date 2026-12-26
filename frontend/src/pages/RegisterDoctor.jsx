import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import { authAPI } from '../api.js';

export default function RegisterDoctor() {
  const navigate = useNavigate();
  const { setCurrentUser, clearUser } = useAuth();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    aadhaar: '',
    studyBackground: '',
    specialization: '',
    password: '',
    confirmPassword: '',
    hospitalId: ''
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
      const res = await authAPI.registerDoctor({
        name: form.name,
        phone: form.phone,
        email: form.email,
        aadhaar: form.aadhaar,
        studyBackground: form.studyBackground,
        specialization: form.specialization,
        password: form.password,
        hospitalId: form.hospitalId || null
      });
      if (res.user) {
        setCurrentUser('doctor', res.user);
        const target = routeForRole(res.user.role || 'doctor');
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
          <UserPlus className="w-5 h-5 text-prana-600" />
          <h2 className="text-xl font-bold text-slate-900">Register as Doctor</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="name">Full name *</label>
              <input
                id="name"
                className="input"
                placeholder="Dr. Anita Rao"
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="email">Email *</label>
              <input
                id="email"
                className="input"
                type="email"
                placeholder="anita@example.com"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="phone">Phone (10 digits) *</label>
              <input
                id="phone"
                className="input"
                placeholder="9123456701"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value.replace(/\D/g, ''))}
                required
                maxLength="10"
              />
            </div>
            <div>
              <label className="label" htmlFor="aadhaar">Aadhaar (12 digits) *</label>
              <input
                id="aadhaar"
                className="input"
                placeholder="444444444444"
                value={form.aadhaar}
                onChange={(e) => update('aadhaar', e.target.value.replace(/\D/g, ''))}
                required
                maxLength="12"
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="studyBackground">Study background *</label>
            <input
              id="studyBackground"
              className="input"
              placeholder="MBBS, MD (General Medicine)"
              value={form.studyBackground}
              onChange={(e) => update('studyBackground', e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="specialization">Specialization *</label>
            <input
              id="specialization"
              className="input"
              placeholder="General Medicine"
              value={form.specialization}
              onChange={(e) => update('specialization', e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="hospitalId">Hospital ID (optional)</label>
            <p className="text-xs text-slate-500 mb-1">Single-hospital membership; leave blank if unaffiliated.</p>
            <input
              id="hospitalId"
              className="input"
              placeholder="123456"
              value={form.hospitalId}
              onChange={(e) => update('hospitalId', e.target.value.replace(/\D/g, ''))}
              maxLength="6"
            />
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
            {sending ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
            {error}
          </div>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-prana-600 hover:underline">
            Sign in
          </Link>
        </p>

        <p className="mt-3 text-center text-xs text-slate-400">
          Your 8-digit doctor ID is generated by the backend after registration.
        </p>
      </div>
    </div>
  );
}
