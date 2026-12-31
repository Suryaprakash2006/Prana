import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import PublicShell from '../components/PublicShell.jsx';
import { authAPI } from '../api.js';

export default function HospitalLogin() {
  const navigate = useNavigate();
  const { setCurrentUser, clearUser } = useAuth();
  const [hospitalId, setHospitalId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      clearUser();
      const res = await authAPI.loginHospital({ hospitalId, password });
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
      setError(err.message || 'Hospital login failed. Try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <PublicShell compact>
      <div className="max-w-md mx-auto px-3 sm:px-6 py-10 sm:py-16">
        <div className="card p-6 sm:p-8 shadow-elevated">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-11 h-11 rounded-2xl bg-prana-50 border border-prana-200 text-prana-600 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-prana-900 leading-tight">Hospital Sign In</h2>
              <p className="text-sm text-ink-muted">Access your hospital verification portal</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="hospitalId">Hospital ID *</label>
              <input
                id="hospitalId"
                className="input font-mono text-sm"
                placeholder="e.g. 123456"
                value={hospitalId}
                onChange={(e) => setHospitalId(e.target.value)}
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

          <p className="mt-6 pt-5 border-t border-prana-border/80 text-center text-sm text-ink-muted">
            Need to register a hospital?{' '}
            <Link to="/register/hospital" className="font-display font-semibold text-prana-600 hover:underline">
              Register hospital
            </Link>
          </p>
        </div>
      </div>
    </PublicShell>
  );
}
