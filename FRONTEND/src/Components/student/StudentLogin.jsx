import { useEffect, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Hash,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import SeoHead from '../common/SeoHead.jsx';
import {
  getStudentMeta,
  getStudentToken,
  saveStudentSession,
  studentApi
} from '../../utils/studentApi.js';
import { PasswordInputWithToggle } from './PasswordRulesChecklist.jsx';

export default function StudentLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '';

  const [loginMethod, setLoginMethod] = useState('email_password'); // 'email_password' | 'team_id_otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [teamId, setTeamId] = useState(searchParams.get('teamId') || '');

  const [otpStage, setOtpStage] = useState(null); // { email, purpose, teamId, msg }
  const [otp, setOtp] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = getStudentToken();
    const meta = getStudentMeta();
    if (token && meta) {
      if (meta.mustChangePassword) {
        navigate('/student/change-password', { replace: true });
      } else if (redirectTarget && redirectTarget.startsWith('/student/')) {
        navigate(redirectTarget, { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    }
  }, [navigate, redirectTarget]);

  const completeAuthNavigation = ({ token, student, activeTeamId = '', mustChangePassword }) => {
    saveStudentSession({
      token,
      student,
      activeTeamId
    });
    if (mustChangePassword) {
      toast('Mandatory first-login password update required.');
      const nextUrl = redirectTarget
        ? `/student/change-password?redirect=${encodeURIComponent(redirectTarget)}`
        : '/student/change-password';
      navigate(nextUrl, { replace: true });
      return;
    }
    toast.success('Signed in to Student Dashboard!');
    if (redirectTarget && redirectTarget.startsWith('/student/')) {
      navigate(redirectTarget, { replace: true });
    } else {
      navigate('/student/dashboard', { replace: true });
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await studentApi.post('/api/student/login', {
        email: email.trim(),
        password
      });
      const data = res.data || {};
      if (data.requiresOtpVerification) {
        setOtpStage({
          email: data.email || email.trim().toLowerCase(),
          purpose: data.purpose || 'verify_default_password',
          teamId: '',
          msg: data.msg
        });
        toast.success('Verification OTP sent to your registered email.');
        return;
      }
      completeAuthNavigation(data);
    } catch (err) {
      const errData = err.response?.data;
      if (errData?.requiresOtpVerification) {
        setOtpStage({
          email: errData.email || email.trim().toLowerCase(),
          purpose: errData.purpose || 'verify_default_password',
          teamId: '',
          msg: errData.msg
        });
        toast(errData.msg);
      } else {
        const msg = errData?.msg || errData?.message || 'Unable to sign in. Verify your email and password.';
        setError(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTeamIdOtpRequest = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await studentApi.post('/api/student/login/team-id', {
        teamId: teamId.trim(),
        email: email.trim()
      });
      const data = res.data || {};
      setOtpStage({
        email: data.email || email.trim().toLowerCase(),
        purpose: 'login_team_id',
        teamId: data.teamId || teamId.trim(),
        msg: data.msg
      });
      toast.success('6-digit OTP dispatched to your registered email!');
    } catch (err) {
      const msg = err.response?.data?.msg || err.response?.data?.message || 'Failed to send verification OTP.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit verification code sent to your email.');
      return;
    }
    setLoading(true);
    try {
      const res = await studentApi.post('/api/student/verify-otp', {
        email: otpStage.email,
        otp: otp.trim(),
        purpose: otpStage.purpose
      });
      completeAuthNavigation(res.data || {});
    } catch (err) {
      const msg = err.response?.data?.msg || 'OTP verification failed. Please double-check the code.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!otpStage) return;
    setError('');
    setLoading(true);
    try {
      if (otpStage.purpose === 'login_team_id') {
        const res = await studentApi.post('/api/student/login/team-id', {
          teamId: otpStage.teamId || teamId.trim(),
          email: otpStage.email
        });
        toast.success(res.data?.msg || 'New OTP sent!');
      } else {
        const res = await studentApi.post('/api/student/login', {
          email: otpStage.email,
          password
        });
        toast.success(res.data?.msg || 'Verification OTP re-sent!');
      }
    } catch (err) {
      const msg = err.response?.data?.msg || 'Unable to resend OTP right now.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen ss-navy-hero text-white py-10 px-4 sm:px-6 flex items-center justify-center">
      <SeoHead
        title="Student Leader Login | CROSSROADS 2k27"
        description="Sign in to the CROSSROADS 2k27 Team Leader Student Dashboard for team management and RSVP confirmation."
        path="/student/login"
        robots="noindex, nofollow"
      />

      <Motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-md"
      >
        <div className="mb-5 flex flex-wrap justify-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition"
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#dec8a0]/15 hover:bg-[#dec8a0]/25 border border-[#dec8a0]/35 text-xs font-semibold text-[#dec8a0] transition"
          >
            <span>Register Event</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c88c32]/20 border border-[#dec8a0]/40 text-[#dec8a0] text-[11px] font-bold uppercase tracking-[0.16em] mb-3">
            <UserCheck size={13} />
            Team Leader Portal Only
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Student <span className="text-[#dec8a0]">Dashboard</span>
          </h1>
          <p className="text-white/75 mt-2 text-xs sm:text-sm max-w-sm mx-auto">
            Manage registered squads, view event briefings, and confirm pre-event attendance (RSVP).
          </p>
        </div>

        <div className="bg-white text-[#223668] border border-[#223668]/15 rounded-2xl p-6 sm:p-8 shadow-2xl">
          {!otpStage ? (
            <>
              {/* Tab Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#f5f6fa] border border-[#223668]/15 rounded-xl mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('email_password');
                    setError('');
                  }}
                  className={`py-2.5 px-2 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                    loginMethod === 'email_password'
                      ? 'bg-[#223668] text-white shadow-sm'
                      : 'text-[#64748b] hover:text-[#223668]'
                  }`}
                >
                  Email & Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('team_id_otp');
                    setError('');
                  }}
                  className={`py-2.5 px-2 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                    loginMethod === 'team_id_otp'
                      ? 'bg-[#223668] text-white shadow-sm'
                      : 'text-[#64748b] hover:text-[#223668]'
                  }`}
                >
                  Team ID + Email OTP
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700 font-medium">
                  <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
                  <span>{error}</span>
                </div>
              )}

              {loginMethod === 'email_password' ? (
                <form onSubmit={handlePasswordLogin} className="space-y-4">
                  <div className="space-y-1.5 text-left">
                    <label className="lc-font-heading text-[11px] font-bold uppercase tracking-[0.12em] text-[#223668] block">
                      Registered Leader Email *
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929cb5]" size={17} />
                      <input
                        type="email"
                        autoComplete="username"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="leader@college.edu"
                        required
                        className="w-full bg-white border border-[#9e9e9e] rounded-xl pl-10 pr-4 py-3 text-sm text-[#223668] placeholder-[#929cb5] focus:outline-none focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20 transition"
                      />
                    </div>
                  </div>

                  <PasswordInputWithToggle
                    label="Password *"
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password (or temp password on first login)"
                    autoComplete="current-password"
                  />

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="text-[#64748b]">First login uses email verification.</span>
                    <Link
                      to="/student/forgot-password"
                      className="font-bold text-[#176b9b] hover:text-[#223668] hover:underline"
                    >
                      Forgot Password?
                    </Link>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl bg-[#223668] hover:bg-[#16254b] text-white font-bold text-xs uppercase tracking-[0.12em] shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Authenticating...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={16} />
                        <span>Sign In to Student Portal</span>
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleTeamIdOtpRequest} className="space-y-4">
                  <div className="p-3 rounded-xl bg-[#eff6ff] border border-[#223668]/15 text-[11px] text-[#1e3a8a] leading-relaxed">
                    <strong>OTP Security:</strong> Knowing a Team ID and email alone never grants access. A 6-digit one-time verification code will be mailed to the leader&apos;s inbox.
                  </div>

                  <div className="space-y-1.5 text-left">
                    <label className="lc-font-heading text-[11px] font-bold uppercase tracking-[0.12em] text-[#223668] block">
                      Official Team ID *
                    </label>
                    <div className="relative">
                      <Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929cb5]" size={17} />
                      <input
                        type="text"
                        value={teamId}
                        onChange={(e) => setTeamId(e.target.value)}
                        placeholder="e.g. HIET/CR/2027/012"
                        required
                        className="w-full bg-white border border-[#9e9e9e] rounded-xl pl-10 pr-4 py-3 text-sm font-mono text-[#223668] placeholder-[#929cb5] focus:outline-none focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20 transition uppercase"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 text-left">
                    <label className="lc-font-heading text-[11px] font-bold uppercase tracking-[0.12em] text-[#223668] block">
                      Registered Leader Email *
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929cb5]" size={17} />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="leader@college.edu"
                        required
                        className="w-full bg-white border border-[#9e9e9e] rounded-xl pl-10 pr-4 py-3 text-sm text-[#223668] placeholder-[#929cb5] focus:outline-none focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20 transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl bg-[#c88c32] hover:bg-[#b57b28] text-white font-bold text-xs uppercase tracking-[0.12em] shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Sending Verification OTP...</span>
                      </>
                    ) : (
                      <>
                        <KeyRound size={16} />
                        <span>Send Email Verification OTP</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#f5f6fa] border border-[#223668]/20 text-left space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#c88c32]">
                  Email Ownership Verification
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">
                  {otpStage.msg || `Enter the 6-digit code sent to ${otpStage.email}.`}
                </p>
                <div className="text-xs font-mono font-bold text-[#223668] pt-1">
                  {otpStage.email} {otpStage.teamId ? `• ${otpStage.teamId}` : ''}
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700 font-medium">
                  <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5 text-left">
                <label className="lc-font-heading text-[11px] font-bold uppercase tracking-[0.12em] text-[#223668] block">
                  6-Digit Verification OTP *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit code"
                  required
                  className="w-full text-center font-mono text-2xl font-black tracking-[0.45em] bg-white border border-[#9e9e9e] rounded-xl px-4 py-3 text-[#223668] placeholder-[#929cb5] focus:outline-none focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20 transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full py-3.5 rounded-xl bg-[#223668] hover:bg-[#16254b] text-white font-bold text-xs uppercase tracking-[0.12em] shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Verifying OTP...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} />
                    <span>Verify & Continue</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOtpStage(null);
                    setOtp('');
                    setError('');
                  }}
                  className="font-semibold text-[#64748b] hover:text-[#223668] cursor-pointer"
                >
                  &larr; Change Login Details
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1 font-bold text-[#176b9b] hover:text-[#223668] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={13} />
                  <span>Resend OTP</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </Motion.div>
    </main>
  );
}
