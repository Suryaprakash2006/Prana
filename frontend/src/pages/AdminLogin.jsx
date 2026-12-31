import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';
import PublicShell from '../components/PublicShell.jsx';
import { authAPI } from '../api.js';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { setCurrentUser, clearUser } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      clearUser();
      const res = await authAPI.loginAdmin({ code });
      if (res.user) {
        setCurrentUser('admin', res.user);
        const target = routeForRole(res.user.role || 'admin');
        if (target) {
          navigate(target, { replace: true });
        } else {
          setError('Unable to determine your portal. Please contact support.');
          navigate('/login', { replace: true });
        }
      }
    } catch (err) {
      setError(err.message || 'Invalid admin code.');
    } finally {
      setSending(false);
    }
  };

  return (
    <PublicShell compact>
      <div className="max-w-md mx-auto px-3 sm:px-6 py-10 sm:py-16">
        <div className="card p-6 sm:p-8 shadow-elevated">
          <div className="flex items-center gap-3 mb-4">
            <span className="w-11 h-11 rounded-2xl bg-prana-50 border border-prana-200 text-prana-600 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-prana-900 leading-tight">Admin Sign In</h2>
              <p className="text-xs text-ink-muted">Administrator portal access</p>
            </div>
          </div>

          <p className="text-sm text-ink-muted mb-6 leading-relaxed">
            Enter the 10-digit admin code from the{' '}
            <span className="font-mono text-xs bg-prana-sage border border-prana-border text-prana-900 px-1.5 py-0.5 rounded-md">
              PRANA_ADMIN_CODE
            </span>{' '}
            environment variable (prototype only).
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="code">Admin code *</label>
              <input
                id="code"
                className="input font-mono tabular-nums tracking-widest text-sm"
                placeholder="1234567890"
                maxLength="10"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
                autoComplete="off"
              />
            </div>

            <button type="submit" disabled={sending} className="btn-primary w-full min-h-[44px]">
              {sending ? 'Signing in…' : 'Sign in as admin'}
            </button>
          </form>

          {error && (
            <div className="mt-4 alert-error">
              {error}
            </div>
          )}

          <p className="mt-6 pt-5 border-t border-prana-border/80 text-center text-xs text-ink-subtle">
            Prototype admin login — no separate password required.
          </p>
        </div>
      </div>
    </PublicShell>
  );
}
