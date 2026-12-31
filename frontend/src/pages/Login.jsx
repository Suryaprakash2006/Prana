import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserCircle, User, Shield } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import PublicShell from '../components/PublicShell.jsx';
import { authAPI } from '../api.js';

const modes = [
  { key: 'patient', label: 'Patient', icon: UserCircle, hint: 'Patient ID or Aadhaar' },
  { key: 'doctor', label: 'Doctor', icon: User, hint: 'Doctor ID or Aadhaar' }
];

export default function Login() {
  const navigate = useNavigate();
  const { setCurrentUser, clearUser } = useAuth();
  const [mode, setMode] = useState('patient');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      // Clear any previous role's state before establishing a new session.
      clearUser();
      const body = { identifier, password };
      const res = mode === 'patient'
        ? await authAPI.loginPatient(body)
        : await authAPI.loginDoctor(body);
      if (res.user) {
        // Normalize role (backend omits it from patient/doctor responses)
        setCurrentUser(mode, res.user);
        const target = routeForRole(res.user.role || mode);
        if (target) {
          navigate(target, { replace: true });
        } else {
          setError('Unable to determine your portal. Please contact support.');
          navigate('/login', { replace: true });
        }
      }
    } catch (err) {
      setError(err.message || 'Login failed. Try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <PublicShell compact>
      <div className="max-w-md mx-auto px-3 sm:px-6 py-10 sm:py-16">
        <div className="card p-6 sm:p-8 shadow-elevated">
          <div className="flex items-start justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-prana-900 mb-1">Welcome back</h2>
              <p className="text-sm text-ink-muted">Sign in to your portal</p>
            </div>
            <span className="w-10 h-10 rounded-2xl bg-prana-50 border border-prana-200 text-prana-600 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-prana-mint border border-prana-border mb-6">
            {modes.map((m) => {
              const active = mode === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMode(m.key)}
                  className={`inline-flex items-center justify-center gap-2 min-h-[40px] px-3 rounded-full text-sm font-display font-semibold transition-colors ${
                    active
                      ? 'bg-prana-600 text-white shadow-sm'
                      : 'text-ink-muted hover:text-prana-900'
                  }`}
                >
                  <m.icon className="w-4 h-4 shrink-0" /> {m.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="identifier">
                {modes.find((m) => m.key === mode).hint}
              </label>
              <input
                id="identifier"
                className="input font-mono text-sm"
                placeholder={
                  mode === 'patient'
                    ? 'e.g. 1234567890 or 111111111111'
                    : 'e.g. 12345678 or 444444444444'
                }
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <PasswordInput
              id="password"
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />

            <button type="submit" disabled={sending} className="btn-primary w-full min-h-[44px]">
              {sending ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {error && (
            <div className="mt-4 alert-error">
              {error}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-prana-border/80 space-y-2 text-center text-sm text-ink-muted">
            <p>
              Don't have an account?{' '}
              <Link
                to={mode === 'patient' ? '/register/patient' : '/register/doctor'}
                className="font-display font-semibold text-prana-600 hover:underline"
              >
                Register as {mode === 'patient' ? 'Patient' : 'Doctor'}
              </Link>
            </p>
            <p className="text-xs text-ink-subtle">
              Hospital staff?{' '}
              <Link to="/hospital/login" className="text-prana-700 font-medium hover:underline">
                Hospital sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
