import { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';
import SeoHead from '../common/SeoHead.jsx';
import { evaluatePasswordRules, studentApi } from '../../utils/studentApi.js';
import PasswordRulesChecklist, { PasswordInputWithToggle } from './PasswordRulesChecklist.jsx';

export default function StudentResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const urlToken = searchParams.get('token') || '';
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { allSatisfied } = evaluatePasswordRules(newPassword, confirmPassword);
  const hasVerifier = Boolean(urlToken.trim() || /^\d{6}$/.test(otp.trim()));
  const canSubmit = Boolean(email.trim()) && hasVerifier && allSatisfied && !loading;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setLoading(true);
    try {
      const res = await studentApi.post('/api/student/reset-password', {
        email: email.trim(),
        ...(urlToken.trim() ? { token: urlToken.trim() } : { otp: otp.trim() }),
        newPassword,
        confirmPassword
      });
      toast.success(res.data?.msg || 'Password reset successfully!');
      navigate('/student/login', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.msg || 'Reset link or OTP is invalid or expired.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen ss-navy-hero text-white py-10 px-4 sm:px-6 flex items-center justify-center">
      <SeoHead
        title="Reset Password | CROSSROADS 2k27 Student Portal"
        description="Complete secure password reset for your CROSSROADS 2k27 Team Leader account."
        path="/student/reset-password"
        robots="noindex, nofollow"
      />

      <Motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg"
      >
        <div className="mb-5 flex justify-center">
          <Link
            to="/student/login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition"
          >
            <ArrowLeft size={14} />
            <span>Back to Student Login</span>
          </Link>
        </div>

        <div className="bg-white text-[#223668] border border-[#223668]/15 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-start gap-3 mb-5 pb-4 border-b border-[#223668]/12">
            <div className="w-11 h-11 rounded-xl bg-[#223668] text-[#dec8a0] flex items-center justify-center shrink-0">
              <KeyRound size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#223668]">Reset Student Password</h1>
              <p className="text-xs text-[#64748b] mt-1">
                {urlToken
                  ? 'Verified single-use token detected. Choose your strong personal password below.'
                  : 'Enter your registered email and the 6-digit verification code from your email.'}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700 font-medium">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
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

            {!urlToken && (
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
                  className="w-full text-center font-mono text-xl font-bold tracking-[0.35em] bg-white border border-[#9e9e9e] rounded-xl px-4 py-2.5 text-[#223668] placeholder-[#929cb5] focus:outline-none focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20 transition"
                />
              </div>
            )}

            <PasswordInputWithToggle
              label="Enter New Password *"
              name="newPassword"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Create strong new password"
            />

            <PasswordInputWithToggle
              label="Re-enter New Password *"
              name="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter exact new password"
            />

            <PasswordRulesChecklist newPassword={newPassword} confirmPassword={confirmPassword} />

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full py-3.5 rounded-xl bg-[#223668] hover:bg-[#16254b] text-white font-bold text-xs uppercase tracking-[0.12em] shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Resetting Password...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  <span>Reset Password</span>
                </>
              )}
            </button>
          </form>
        </div>
      </Motion.div>
    </main>
  );
}
