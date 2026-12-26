import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';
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
    <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="card">
        <div className="flex items-center gap-2 mb-6">
          <Shield className="w-5 h-5 text-prana-600" />
          <h2 className="text-xl font-bold text-slate-900">Admin Sign In</h2>
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Enter the 10-digit admin code from the{' '}
          <span className="font-mono text-xs bg-slate-100 px-1.5 rounded">PRANA_ADMIN_CODE</span>{' '}
          environment variable (prototype only).
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="code">Admin code *</label>
            <input
              id="code"
              className="input font-mono text-sm"
              placeholder="1234567890"
              maxLength="10"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              required
              autoComplete="off"
            />
          </div>

          <button type="submit" disabled={sending} className="btn-primary w-full">
            {sending ? 'Signing in…' : 'Sign in as admin'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700">
            {error}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-slate-500">
          Prototype admin login — no separate password required.
        </p>
      </div>
    </div>
  );
}
