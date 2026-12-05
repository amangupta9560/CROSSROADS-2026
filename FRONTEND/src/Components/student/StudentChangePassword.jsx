import { useEffect, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, KeyRound, Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import SeoHead from '../common/SeoHead.jsx';
import {
  clearStudentSession,
  evaluatePasswordRules,
  getStudentMeta,
  getStudentToken,
  saveStudentSession,
  studentApi
} from '../../utils/studentApi.js';
import PasswordRulesChecklist, { PasswordInputWithToggle } from './PasswordRulesChecklist.jsx';

export default function StudentChangePassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '';

  const [studentMeta, setStudentMeta] = useState(() => getStudentMeta());
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = getStudentToken();
    if (!token) {
      navigate('/student/login', { replace: true });
      return;
    }
    studentApi
      .get('/api/student/me')
      .then((res) => {
        if (res.data?.student) {
          setStudentMeta(res.data.student);
          saveStudentSession({ student: res.data.student });
        }
      })
      .catch(() => {
        clearStudentSession();
        navigate('/student/login', { replace: true });
      });
  }, [navigate]);

  const { allSatisfied } = evaluatePasswordRules(newPassword, confirmPassword);
  const isMandatoryGate = Boolean(studentMeta?.mustChangePassword);
  const canSubmit = allSatisfied && (isMandatoryGate || Boolean(currentPassword)) && !loading;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setLoading(true);

    try {
      const res = await studentApi.post('/api/student/change-password', {
        ...(isMandatoryGate ? {} : { currentPassword }),
        newPassword,
        confirmPassword
      });

      const { token, student } = res.data || {};
      saveStudentSession({ token, student });
      toast.success('Password updated! Opening your Student Dashboard...');
      if (redirectTarget && redirectTarget.startsWith('/student/')) {
        navigate(redirectTarget, { replace: true });
      } else {
        navigate('/student/dashboard', { replace: true });
      }
    } catch (err) {
      const msg = err.response?.data?.msg || 'Failed to update password. Check requirements and try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen ss-navy-hero text-white py-10 px-4 sm:px-6 flex items-center justify-center">
      <SeoHead
        title="Set New Password | CROSSROADS 2k27 Student Portal"
        description="Mandatory security password update for CROSSROADS 2k27 Team Leaders."
        path="/student/change-password"
        robots="noindex, nofollow"
      />

      <Motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg"
      >
        <div className="mb-5 flex items-center justify-between">
          {isMandatoryGate ? (
            <button
              type="button"
              onClick={() => {
                clearStudentSession();
                navigate('/student/login');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/student/dashboard')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Back to Dashboard</span>
            </button>
          )}
          {studentMeta?.email && (
            <span className="text-xs font-mono text-[#dec8a0] truncate max-w-[230px]">
              {studentMeta.email}
            </span>
          )}
        </div>

        <div className="bg-white text-[#223668] border border-[#223668]/15 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-start gap-3 mb-5 pb-4 border-b border-[#223668]/12">
            <div className="w-11 h-11 rounded-xl bg-[#223668] text-[#dec8a0] flex items-center justify-center shrink-0">
              <KeyRound size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#223668]">
                {isMandatoryGate ? 'Mandatory First-Login Password Update' : 'Update Account Password'}
              </h1>
              <p className="text-xs text-[#64748b] mt-1 leading-relaxed">
                {isMandatoryGate
                  ? 'You cannot access the Student Dashboard with the shared default password. Set your strong personal password below.'
                  : 'Update your account password. Previous sessions will be invalidated automatically.'}
              </p>
            </div>
          </div>

          {isMandatoryGate && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-900">
              <ShieldAlert size={16} className="shrink-0 mt-0.5 text-amber-700" />
              <span>
                Security Requirement: Temporary default password (<strong>Crossroads@2027</strong>) must be replaced before managing your team or submitting RSVP.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700 font-medium">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isMandatoryGate && (
              <PasswordInputWithToggle
                label="Current Password *"
                name="currentPassword"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                autoComplete="current-password"
              />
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
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </form>
        </div>
      </Motion.div>
    </main>
  );
}
