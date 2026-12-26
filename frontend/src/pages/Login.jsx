import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { UserCircle, User } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';

import PasswordInput from '../components/PasswordInput.jsx';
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
    <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="card">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">Welcome back</h2>
            <p className="text-sm text-slate-600">Sign in to your portal</p>
          </div>
        </div>

        <div className="flex gap-2 mb-6">
          {modes.map((m) => {
            const active = mode === m.key;
            return (
              <button
                key={m.key}
                onClick={() => setMode(m.key)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-prana-600 text-white'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <m.icon className="w-4 h-4 mr-2" /> {m.label}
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
              className="input"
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

          <button type="submit" disabled={sending} className="btn-primary w-full">
            {sending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
            {error}
          </div>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          Don't have an account?{' '}
          <Link
            to={mode === 'patient' ? '/register/patient' : '/register/doctor'}
            className="font-medium text-prana-600 hover:underline"
          >
            Register as {mode === 'patient' ? 'Patient' : 'Doctor'}
          </Link>
        </p>
      </div>
    </div>
  );
}
