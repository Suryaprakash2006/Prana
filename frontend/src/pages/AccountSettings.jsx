import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, KeyRound, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { authAPI } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

const DASHBOARD_PATH = {
  patient: '/dashboard/patient',
  doctor: '/dashboard/doctor',
  hospital: '/dashboard/hospital'
};

function PasswordInput({ label, value, onChange, minLength }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="min-w-0">
      <label className="label">{label}</label>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          className="input pr-11"
          value={value}
          onChange={onChange}
          minLength={minLength}
          required
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-lg text-ink-subtle hover:text-prana-900 hover:bg-prana-50 focus-outline"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export default function AccountSettings() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState(user?.role || '');
  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await authAPI.me();
        const u = res?.user || res?.patient || res?.doctor || res?.hospital || res || user || {};
        const resolvedRole = u.role || user?.role || '';
        if (!active) return;

        setRole(resolvedRole);

        if (resolvedRole === 'patient') {
          setProfile({
            name: u.name || '',
            phone: u.phone || '',
            email: u.email || '',
            gender: u.gender || '',
            dob: u.dob ? String(u.dob).slice(0, 10) : '',
            address: u.address || ''
          });
        } else if (resolvedRole === 'doctor') {
          setProfile({
            name: u.name || '',
            phone: u.phone || '',
            email: u.email || '',
            specialization: u.specialization || '',
            studyBackground: u.studyBackground || '',
            gender: u.gender || '',
            dob: u.dob ? String(u.dob).slice(0, 10) : '',
            address: u.address || ''
          });
        } else if (resolvedRole === 'hospital') {
          setProfile({
            hospitalName: u.hospitalName || u.name || '',
            ceaRegistrationNumber: u.ceaRegistrationNumber || '',
            location: {
              address: u.location?.address || '',
              city: u.location?.city || '',
              state: u.location?.state || '',
              pincode: u.location?.pincode || ''
            },
            contact: {
              phone: u.contact?.phone || u.phone || '',
              email: u.contact?.email || u.email || ''
            }
          });
        }
      } catch (err) {
        if (active) setProfileErr(err.message || 'Failed to load account details');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    setProfileErr('');
    try {
      const res = await authAPI.updateProfile(profile);
      const updated = res?.user || res;
      if (updated && setUser) setUser((prev) => ({ ...prev, ...updated }));
      setProfileMsg('Details updated successfully.');
    } catch (err) {
      setProfileErr(err.message || 'Failed to update details');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');

    if (newPassword !== confirmPassword) {
      setPwdErr('New password and confirm password do not match.');
      return;
    }

    setSavingPwd(true);
    try {
      const res = await authAPI.updatePassword({ currentPassword, newPassword });
      setPwdMsg(res?.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwdErr(err.message || 'Failed to update password');
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading) return null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="page-header">
        <div className="min-w-0">
          <h2 className="page-title">Account Settings</h2>
          <p className="page-subtitle">
            Review and update your registered details or change your password.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(DASHBOARD_PATH[role] || '/')}
          className="btn-outline btn-sm min-h-[40px] self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> Back to portal
        </button>
      </div>

      <form onSubmit={handleSaveProfile} className="card space-y-5">
        <h3 className="font-display font-bold text-prana-900 text-lg pb-3 border-b border-prana-border/70">
          Update Details
        </h3>

        {profileErr && (
          <div className="alert-error">
            {profileErr}
          </div>
        )}
        {profileMsg && (
          <div className="alert-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {profileMsg}
          </div>
        )}

        {role === 'patient' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input
                className="input"
                value={profile.name || ''}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input font-mono tabular-nums text-sm"
                value={profile.phone || ''}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                value={profile.email || ''}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Gender</label>
              <input
                className="input"
                value={profile.gender || ''}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Date of Birth</label>
              <input
                type="date"
                className="input"
                value={profile.dob || ''}
                onChange={(e) => setProfile({ ...profile, dob: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address</label>
              <input
                className="input"
                value={profile.address || ''}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              />
            </div>
          </div>
        )}

        {role === 'doctor' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input
                className="input"
                value={profile.name || ''}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input font-mono tabular-nums text-sm"
                value={profile.phone || ''}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                value={profile.email || ''}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Specialization</label>
              <input
                className="input"
                value={profile.specialization || ''}
                onChange={(e) => setProfile({ ...profile, specialization: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Gender</label>
              <input
                className="input"
                value={profile.gender || ''}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Date of Birth</label>
              <input
                type="date"
                className="input"
                value={profile.dob || ''}
                onChange={(e) => setProfile({ ...profile, dob: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Study Background</label>
              <input
                className="input"
                value={profile.studyBackground || ''}
                onChange={(e) => setProfile({ ...profile, studyBackground: e.target.value })}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address</label>
              <input
                className="input"
                value={profile.address || ''}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              />
            </div>
          </div>
        )}

        {role === 'hospital' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Hospital Name</label>
              <input
                className="input"
                value={profile.hospitalName || ''}
                onChange={(e) => setProfile({ ...profile, hospitalName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">CEA Registration Number</label>
              <input
                className="input font-mono text-sm"
                value={profile.ceaRegistrationNumber || ''}
                onChange={(e) =>
                  setProfile({ ...profile, ceaRegistrationNumber: e.target.value })
                }
                required
              />
            </div>
            <div>
              <label className="label">Contact Phone</label>
              <input
                className="input font-mono tabular-nums text-sm"
                value={profile.contact?.phone || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    contact: { ...profile.contact, phone: e.target.value }
                  })
                }
              />
            </div>
            <div>
              <label className="label">Contact Email</label>
              <input
                type="email"
                className="input"
                value={profile.contact?.email || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    contact: { ...profile.contact, email: e.target.value }
                  })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Address</label>
              <input
                className="input"
                value={profile.location?.address || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    location: { ...profile.location, address: e.target.value }
                  })
                }
              />
            </div>
            <div>
              <label className="label">City</label>
              <input
                className="input"
                value={profile.location?.city || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    location: { ...profile.location, city: e.target.value }
                  })
                }
              />
            </div>
            <div>
              <label className="label">State</label>
              <input
                className="input"
                value={profile.location?.state || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    location: { ...profile.location, state: e.target.value }
                  })
                }
              />
            </div>
            <div>
              <label className="label">Pincode</label>
              <input
                className="input font-mono tabular-nums text-sm"
                value={profile.location?.pincode || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    location: { ...profile.location, pincode: e.target.value }
                  })
                }
              />
            </div>
          </div>
        )}

        <div className="pt-1">
          <button type="submit" disabled={savingProfile} className="btn-primary w-full sm:w-auto px-6">
            <Save className="w-4 h-4 shrink-0" />
            {savingProfile ? 'Saving…' : 'Save Details'}
          </button>
        </div>
      </form>

      <form onSubmit={handleUpdatePassword} className="card space-y-5">
        <h3 className="font-display font-bold text-prana-900 text-lg pb-3 border-b border-prana-border/70">
          Update Password
        </h3>

        {pwdErr && (
          <div className="alert-error">
            {pwdErr}
          </div>
        )}
        {pwdMsg && (
          <div className="alert-success flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {pwdMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <PasswordInput
            label="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <PasswordInput
            label="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={6}
          />
          <PasswordInput
            label="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            minLength={6}
          />
        </div>

        <div className="pt-1">
          <button type="submit" disabled={savingPwd} className="btn-outline w-full sm:w-auto px-6">
            <KeyRound className="w-4 h-4 shrink-0" />
            {savingPwd ? 'Updating…' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
