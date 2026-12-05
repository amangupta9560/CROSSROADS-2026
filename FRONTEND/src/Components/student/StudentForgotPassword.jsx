import { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail, SendHorizontal } from 'lucide-react';
import SeoHead from '../common/SeoHead.jsx';
import { studentApi } from '../../utils/studentApi.js';

export default function StudentForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await studentApi.post('/api/student/forgot-password', {
        email: email.trim()
      });
      setSubmittedMsg(
        res.data?.msg ||
          'If an active Team Leader account matches this email, password reset instructions have been sent.'
      );
      toast.success('Reset instructions sent if account exists.');
    } catch (err) {
      const msg = err.response?.data?.msg || 'Unable to process password reset request.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen ss-navy-hero text-white py-10 px-4 sm:px-6 flex items-center justify-center">
      <SeoHead
        title="Forgot Password | CROSSROADS 2k27 Student Portal"
        description="Recover Team Leader Student Dashboard access securely via time-limited email verification."
        path="/student/forgot-password"
        robots="noindex, nofollow"
      />

      <Motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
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
          <h1 className="text-2xl font-extrabold text-[#223668] mb-1">Forgot Password</h1>
          <p className="text-xs text-[#64748b] mb-6 leading-relaxed">
            Enter your registered Team Leader email address. We will send a secure single-use reset link &amp; verification code valid for 15 minutes.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700 font-medium">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {submittedMsg ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-900">
                <CheckCircle2 size={18} className="shrink-0 text-emerald-600 mt-0.5" />
                <div className="space-y-1.5">
                  <div className="font-bold">Check Your Inbox</div>
                  <p>{submittedMsg}</p>
                </div>
              </div>
              <Link
                to={`/student/reset-password?email=${encodeURIComponent(email.trim())}`}
                className="w-full py-3.5 rounded-xl bg-[#223668] hover:bg-[#16254b] text-white font-bold text-xs uppercase tracking-[0.12em] flex items-center justify-center gap-2"
              >
                <span>Enter Reset OTP Code</span>
              </Link>
            </div>
          ) : (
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

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-[#223668] hover:bg-[#16254b] text-white font-bold text-xs uppercase tracking-[0.12em] shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Sending Reset Email...</span>
                  </>
                ) : (
                  <>
                    <SendHorizontal size={16} />
                    <span>Send Reset Link &amp; OTP</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </Motion.div>
    </main>
  );
}
