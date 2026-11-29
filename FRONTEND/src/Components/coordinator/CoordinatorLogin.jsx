import { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck
} from 'lucide-react';
import SeoHead from '../common/SeoHead.jsx';

export default function CoordinatorLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // First-login mandatory password update gate
  const [requirePasswordUpdate, setRequirePasswordUpdate] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [coordinatorMeta, setCoordinatorMeta] = useState(null);

  const navigate = useNavigate();
  const backendUrl = (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/+$/, '');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);

    const isLiveOrigin =
      typeof window !== 'undefined' &&
      !['localhost', '127.0.0.1'].includes(window.location.hostname);

    if (isLiveOrigin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(backendUrl)) {
      const msg =
        'Frontend build points to localhost:5000. Configure VITE_BACKEND_URL in Netlify to your deployed Vercel backend URL and redeploy.';
      setLoginError(msg);
      toast.error(msg);
      setLoading(false);
      return;
    }

    try {
      const res = await axios.post(`${backendUrl}/api/coordinator/login`, {
        email: email.trim(),
        password
      });

      const { token, coordinator } = res.data || {};
      if (!token || typeof token !== 'string' || !coordinator) {
        const msg = 'Unexpected authentication response from server.';
        setLoginError(msg);
        toast.error(msg);
        return;
      }

      sessionStorage.setItem('coordinatorToken', token);

      if (coordinator.mustChangePassword) {
        setCoordinatorMeta(coordinator);
        setRequirePasswordUpdate(true);
        toast('Initial password detected — please set a new password to continue.');
        return;
      }

      toast.success(`Welcome back, ${coordinator.name}!`);
      navigate('/coordinator/dashboard');
    } catch (err) {
      const msg =
        err.response?.data?.msg ||
        err.response?.data?.message ||
        'Unable to sign in. Please verify your credentials.';
      setLoginError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFirstPasswordChange = async (e) => {
    e.preventDefault();
    setLoginError('');

    if (newPassword.length < 8) {
      setLoginError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setLoginError('New password and confirmation do not match.');
      return;
    }
    if (newPassword === password) {
      setLoginError('New password must differ from your initial password.');
      return;
    }

    const token = sessionStorage.getItem('coordinatorToken');
    if (!token) {
      setRequirePasswordUpdate(false);
      setLoginError('Session expired. Please sign in again.');
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post(
        `${backendUrl}/api/coordinator/change-password`,
        { currentPassword: password, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data?.token) {
        sessionStorage.setItem('coordinatorToken', res.data.token);
      }
      toast.success('Password updated! Entering coordinator portal...');
      navigate('/coordinator/dashboard');
    } catch (err) {
      const msg = err.response?.data?.msg || 'Failed to update password';
      setLoginError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full bg-slate-900/70 border border-emerald-500/25 rounded-xl px-4 py-3 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/15 transition';

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#060D09] via-[#0B1912] to-[#08100C] text-gray-100 py-10 px-4 sm:px-6 flex items-center justify-center">
      <SeoHead
        title="Event Coordinator Login | CROSSROADS 2027"
        description="Restricted event coordinator portal for CROSSROADS 2027 at HIET Ghaziabad."
        path="/coordinator/login"
        robots="noindex, nofollow"
      />

      <Motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="w-full max-w-md"
      >
        <div className="mb-6 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-gray-300 hover:text-white transition"
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/30 text-xs font-semibold text-amber-300 transition"
          >
            <span>Admin Login</span>
          </Link>
        </div>

        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold uppercase tracking-widest mb-3">
            <ShieldCheck size={14} />
            <span>Read-Only Event Portal</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300 bg-clip-text text-transparent">
            {requirePasswordUpdate ? 'Set New Password' : 'Coordinator Login'}
          </h1>
          <p className="text-sm text-gray-400 mt-2">
            {requirePasswordUpdate
              ? `Signed in as ${coordinatorMeta?.name || email}. Update your temporary password to unlock your assigned event.`
              : 'Access registrations & exports strictly for your assigned CROSSROADS 2027 arena(s)'}
          </p>
        </div>

        {!requirePasswordUpdate ? (
          <form
            onSubmit={handleLoginSubmit}
            className="bg-slate-900/70 backdrop-blur-xl border border-emerald-500/25 rounded-3xl p-7 sm:p-8 shadow-2xl space-y-5"
          >
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Coordinator Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 text-gray-500" size={18} />
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="coord.event@hietgroup.org"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 text-gray-500" size={18} />
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            {loginError && (
              <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-start gap-2.5 leading-relaxed">
                <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-slate-950 font-extrabold text-sm tracking-wide transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading && <Loader2 className="animate-spin" size={18} />}
              <span>{loading ? 'Verifying...' : 'Sign In to Event Portal'}</span>
            </button>
          </form>
        ) : (
          <form
            onSubmit={handleFirstPasswordChange}
            className="bg-slate-900/70 backdrop-blur-xl border border-amber-500/35 rounded-3xl p-7 sm:p-8 shadow-2xl space-y-5"
          >
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
              For security, first-time login requires replacing your temporary password before event data is accessible.
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                New Password (min 8 characters)
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-3.5 text-gray-500" size={18} />
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 text-gray-500" size={18} />
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>

            {loginError && (
              <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-start gap-2.5 leading-relaxed">
                <AlertCircle size={16} className="text-red-400 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-slate-950 font-extrabold text-sm tracking-wide transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading && <Loader2 className="animate-spin" size={18} />}
              <span>{loading ? 'Updating Password...' : 'Save New Password & Continue'}</span>
            </button>
          </form>
        )}
      </Motion.div>
    </main>
  );
}
