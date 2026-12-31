import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import PublicShell from '../components/PublicShell.jsx';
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
    confirmPassword: ''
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
        password: form.password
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
    <PublicShell compact>
      <div className="max-w-xl mx-auto px-3 sm:px-6 py-10 sm:py-14">
        <div className="card p-6 sm:p-8 shadow-elevated">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-11 h-11 rounded-2xl bg-prana-50 border border-prana-200 text-prana-600 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-prana-900 leading-tight">Register as Doctor</h2>
              <p className="text-sm text-ink-muted">Submit your credentials for hospital verification</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="phone">Phone (10 digits) *</label>
                <input
                  id="phone"
                  className="input font-mono tabular-nums text-sm"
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
                  className="input font-mono tabular-nums text-sm"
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
              {sending ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          {error && (
            <div className="mt-4 alert-error">
              {error}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-prana-border/80 space-y-2 text-center">
            <p className="text-sm text-ink-muted">
              Already have an account?{' '}
              <Link to="/login" className="font-display font-semibold text-prana-600 hover:underline">
                Sign in
              </Link>
            </p>
            <p className="text-xs text-ink-subtle">
              Your 8-digit doctor ID is generated by the backend after registration.
            </p>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
