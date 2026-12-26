import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useAuth, routeForRole } from '../context/AuthContext.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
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
    <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="card">
        <div className="flex items-center gap-2 mb-6">
          <Building2 className="w-5 h-5 text-prana-600" />
          <h2 className="text-xl font-bold text-slate-900">Hospital Sign In</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="hospitalId">Hospital ID *</label>
            <input
              id="hospitalId"
              className="input"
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
          Need to register a hospital?{' '}
          <Link to="/register/hospital" className="font-medium text-prana-600 hover:underline">
            Register hospital
          </Link>
        </p>
      </div>
    </div>
  );
}
