import { useEffect, useMemo, useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
  XCircle
} from 'lucide-react';
import { COLLEGES, COURSES, YEARS } from '../registration/registrationData.js';
import { resolveCollegeFormState, studentApi } from '../../utils/studentApi.js';

const RSVP_STATUS_STYLES = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  grey: 'bg-slate-100 text-slate-700 border-slate-300'
};

function CountdownChip({ deadline }) {
  const [remaining, setRemaining] = useState('');

  useEffect(() => {
    if (!deadline) return undefined;
    const update = () => {
      const diff = new Date(deadline).getTime() - Date.now();
      if (diff <= 0) {
        setRemaining('Deadline Closed');
        return;
      }
      const days = Math.floor(diff / (24 * 3600 * 1000));
      const hours = Math.floor((diff % (24 * 3600 * 1000)) / (3600 * 1000));
      const mins = Math.floor((diff % (3600 * 1000)) / (60 * 1000));
      setRemaining(`${days}d ${hours}h ${mins}m left`);
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [deadline]);

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#223668]/20 font-mono text-xs font-bold text-[#223668]">
      <Clock size={13} className="text-[#c88c32]" />
      <span>{remaining || 'Calculating...'}</span>
    </span>
  );
}

const DECLARATION_TEXT =
  'I confirm that the attendance information and participant details provided above are accurate. I understand that the submitted information will be used for final event attendance preparation and cannot be modified without administrative approval.';

export default function StudentRsvpPanel({ registrationId, rsvpToken = '', onUpdated }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [decisions, setDecisions] = useState({});
  const [replacingForId, setReplacingForId] = useState(null);
  const [replacementForm, setReplacementForm] = useState({
    name: '',
    email: '',
    mobile: '',
    college: '',
    customCollege: '',
    course: '',
    year: ''
  });
  const [reviewStep, setReviewStep] = useState(false);
  const [declarationAccepted, setDeclarationAccepted] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const loadRsvp = async () => {
    if (!registrationId) return;
    setLoading(true);
    try {
      const qs = rsvpToken ? `?rsvpToken=${encodeURIComponent(rsvpToken)}` : '';
      const res = await studentApi.get(`/api/student/registrations/${registrationId}/rsvp${qs}`);
      const payload = res.data;
      setData(payload);

      const responses = payload?.rsvp?.participantResponses || [];
      const init = {};
      responses.forEach((p) => {
        init[p.participantId] = {
          action:
            p.replacementStatus === 'replaced'
              ? 'replace'
              : p.attendanceStatus === 'will_attend' || p.attendanceStatus === 'will_not_attend'
                ? p.attendanceStatus
                : '',
          replacement: null
        };
      });

      const pre = payload?.emailPreselection;
      if (pre?.participantId && init[pre.participantId] && !payload?.rsvp?.initialSubmittedAt) {
        if (pre.action === 'replace' && pre.participantId !== 'LEADER') {
          const target = responses.find((p) => p.participantId === pre.participantId);
          if (target) {
            const cState = resolveCollegeFormState(target.currentMemberSnapshot?.college || '');
            setReplacementForm({
              name: '',
              email: '',
              mobile: '',
              college: cState.college,
              customCollege: cState.customCollege,
              course: target.currentMemberSnapshot?.course || '',
              year: target.currentMemberSnapshot?.year || ''
            });
            setReplacingForId(pre.participantId);
          }
        } else if (['will_attend', 'will_not_attend'].includes(pre.action)) {
          init[pre.participantId] = { action: pre.action, replacement: null };
        }
      }

      setDecisions(init);
      setReviewStep(false);
      setDeclarationAccepted(false);
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to load RSVP portal data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRsvp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registrationId, rsvpToken]);

  const participants = useMemo(
    () => data?.rsvp?.participantResponses || [],
    [data]
  );

  const reviewStats = useMemo(() => {
    const confirmed = [];
    const notAttending = [];
    const replaced = [];
    let leaderAttending = null;

    participants.forEach((p) => {
      const d = decisions[p.participantId] || {};
      const isLeaderOrSolo = p.participantRole === 'leader' || p.participantRole === 'solo';
      if (d.action === 'will_attend') {
        confirmed.push({ ...p, activeSnap: p.currentMemberSnapshot });
        if (isLeaderOrSolo) leaderAttending = true;
      } else if (d.action === 'will_not_attend') {
        notAttending.push({ ...p, activeSnap: p.currentMemberSnapshot });
        if (isLeaderOrSolo) leaderAttending = false;
      } else if (d.action === 'replace' && d.replacement) {
        const repObj = {
          ...p,
          activeSnap: d.replacement
        };
        confirmed.push(repObj);
        replaced.push(repObj);
      }
    });

    const minSize = data?.registration?.minSize || 1;
    const issues = [];
    if (leaderAttending === false) {
      issues.push('Team Leader selected "Will Not Attend" — registration will be flagged for Administrative Review.');
    }
    if (confirmed.length < minSize) {
      issues.push(`Confirmed count (${confirmed.length}) is below minimum required (${minSize}) — Admin Review required.`);
    }

    return {
      confirmed,
      notAttending,
      replaced,
      allChosen: participants.length > 0 && participants.every((p) => Boolean(decisions[p.participantId]?.action)),
      willFlagForReview: issues.length > 0,
      issues
    };
  }, [participants, decisions, data]);

  const handleSelectAction = (p, action) => {
    const isLeaderOrSolo = p.participantRole === 'leader' || p.participantRole === 'solo';
    if (isLeaderOrSolo && action === 'replace') return;

    if (action === 'replace') {
      const cState = resolveCollegeFormState(p.currentMemberSnapshot?.college || data?.registration?.college || '');
      setReplacementForm({
        name: decisions[p.participantId]?.replacement?.name || '',
        email: decisions[p.participantId]?.replacement?.email || '',
        mobile: decisions[p.participantId]?.replacement?.mobile || '',
        college: decisions[p.participantId]?.replacement?.collegeSelect || cState.college,
        customCollege: decisions[p.participantId]?.replacement?.customCollege || cState.customCollege,
        course: decisions[p.participantId]?.replacement?.course || p.currentMemberSnapshot?.course || '',
        year: decisions[p.participantId]?.replacement?.year || p.currentMemberSnapshot?.year || ''
      });
      setReplacingForId(p.participantId);
      return;
    }

    setDecisions((prev) => ({
      ...prev,
      [p.participantId]: { action, replacement: null }
    }));
  };

  const handleSaveReplacement = (e) => {
    e.preventDefault();
    if (!replacingForId) return;
    if (replacementForm.college === 'OTHER' && !replacementForm.customCollege.trim()) {
      toast.error('Please specify institution name for OTHER.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(replacementForm.mobile)) {
      toast.error('Valid 10-digit Indian mobile number is required.');
      return;
    }

    const finalCollege =
      replacementForm.college === 'OTHER'
        ? replacementForm.customCollege.trim()
        : replacementForm.college;

    setDecisions((prev) => ({
      ...prev,
      [replacingForId]: {
        action: 'replace',
        replacement: {
          name: replacementForm.name.trim(),
          email: replacementForm.email.trim().toLowerCase(),
          mobile: replacementForm.mobile,
          collegeSelect: replacementForm.college,
          college: finalCollege,
          customCollege: replacementForm.customCollege.trim(),
          course: replacementForm.course,
          year: replacementForm.year
        }
      }
    }));
    setReplacingForId(null);
    toast.success('Replacement member staged. Review all decisions before final submission.');
  };

  const handleFinalSubmit = async () => {
    if (!declarationAccepted || submitting) return;
    setSubmitting(true);
    try {
      const idempotencyKey = `rsvp-${registrationId}-${Date.now()}`;
      const responsesPayload = participants.map((p) => {
        const d = decisions[p.participantId] || {};
        return {
          participantId: p.participantId,
          action: d.action,
          ...(d.action === 'replace' && d.replacement ? { replacement: d.replacement } : {})
        };
      });

      const res = await studentApi.post(`/api/student/registrations/${registrationId}/rsvp/submit`, {
        responses: responsesPayload,
        declarationAccepted: true,
        idempotencyKey
      });

      toast.success(res.data?.msg || 'RSVP response submitted successfully!');
      setConfirmModalOpen(false);
      await loadRsvp();
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to submit RSVP confirmation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcknowledgeVerification = async () => {
    setVerifying(true);
    try {
      const res = await studentApi.post(`/api/student/registrations/${registrationId}/rsvp/verify`);
      toast.success(res.data?.msg || 'Verification acknowledged!');
      await loadRsvp();
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to acknowledge verification.');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-[#223668]/15 rounded-2xl p-10 flex flex-col items-center justify-center gap-3 text-[#223668]">
        <Loader2 size={28} className="animate-spin text-[#c88c32]" />
        <span className="text-xs font-mono font-bold uppercase tracking-wider">Loading RSVP System...</span>
      </div>
    );
  }

  if (!data) return null;

  const { registration, rsvp, deadlines, permissions, verificationLogs = [] } = data;
  const display = rsvp?.displayStatus || { code: 'not_initiated', label: 'Not Initiated', tone: 'grey' };
  const pillStyle = RSVP_STATUS_STYLES[display.tone] || RSVP_STATUS_STYLES.grey;

  return (
    <div className="space-y-5">
      {/* Top RSVP Status Card */}
      <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#c88c32]">
              RSVP &amp; Pre-Event Attendance Confirmation
            </span>
            <h2 className="text-xl font-extrabold text-[#223668] mt-0.5">
              {registration.eventName} &bull; {registration.teamId}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${pillStyle}`}>
              <ShieldCheck size={14} />
              <span>{display.label}</span>
            </span>
            {permissions.isInitiated && <CountdownChip deadline={deadlines.submissionDeadline} />}
          </div>
        </div>

        {/* Before RSVP Initiated State (Exact required message) */}
        {!permissions.isInitiated ? (
          <div className="p-5 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 flex items-start gap-3">
            <Clock size={22} className="text-[#c88c32] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm text-[#334155]">
              <p className="font-bold text-[#223668]">
                Attendance confirmation has not started yet. You will be notified once the RSVP process begins.
              </p>
              <p className="text-xs text-[#64748b]">
                Official RSVP Period: <strong>25 January 2027 – 2 February 2027 (Asia/Kolkata IST)</strong>.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/10">
              <span className="text-[10px] uppercase font-bold text-[#64748b] block">Active Round</span>
              <span className="font-extrabold text-[#223668] text-base">Round {rsvp.currentRound} of 3</span>
            </div>
            <div className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/10">
              <span className="text-[10px] uppercase font-bold text-[#64748b] block">Confirmed Attending</span>
              <span className="font-extrabold text-emerald-700 text-base">
                {rsvp.confirmedParticipantCount} / {registration.teamSize}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/10">
              <span className="text-[10px] uppercase font-bold text-[#64748b] block">Eligibility Status</span>
              <span className="font-bold text-[#223668]">
                {rsvp.eligibilityStatus === 'requires_admin_review'
                  ? 'Admin Review Needed'
                  : rsvp.eligibilityStatus === 'eligible'
                    ? 'Eligible'
                    : 'Pending Submission'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/10">
              <span className="text-[10px] uppercase font-bold text-[#64748b] block">Deadline (IST)</span>
              <span className="font-bold text-[#b91c1c]">
                {new Date(deadlines.submissionDeadline).toLocaleString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
          </div>
        )}

        {rsvp?.eligibilityStatus === 'requires_admin_review' && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert size={17} className="text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong className="block">Administrative Review Flagged</strong>
              <span>{(rsvp.adminReviewReasons || []).join(' ')}</span>
            </div>
          </div>
        )}
      </div>

      {/* Case A: Initial RSVP Already Submitted (Read-Only + Round 2/3 Verification Acknowledgment) */}
      {permissions.isInitiated && permissions.hasSubmitted && (
        <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#223668]/12">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <Lock size={14} />
                Locked Authoritative RSVP Record
              </span>
              <p className="text-xs text-[#64748b] mt-0.5">
                Submitted on {new Date(rsvp.initialSubmittedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST. Attendance choices and team composition cannot be modified by students.
              </p>
            </div>
            {permissions.canAcknowledgeRound && display.code !== 'verified' && (
              <button
                type="button"
                disabled={verifying}
                onClick={handleAcknowledgeVerification}
                className="px-4 py-2.5 rounded-xl bg-[#223668] hover:bg-[#16254b] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
              >
                {verifying ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={15} />}
                <span>Verify &amp; Acknowledge Round {rsvp.currentRound}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {participants.map((p) => {
              const snap = p.currentMemberSnapshot || {};
              const isAttending = p.attendanceStatus === 'will_attend';
              const badgeCls =
                p.replacementStatus === 'replaced'
                  ? RSVP_STATUS_STYLES.blue
                  : isAttending
                    ? RSVP_STATUS_STYLES.green
                    : RSVP_STATUS_STYLES.red;

              return (
                <div
                  key={p.participantId}
                  className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[#223668]">{snap.name}</div>
                      <div className="text-xs font-mono text-[#64748b]">{snap.email}</div>
                      <div className="text-[11px] font-bold uppercase text-[#c88c32] mt-0.5">
                        {p.participantRole === 'solo'
                          ? 'Solo Participant'
                          : p.participantRole === 'leader'
                            ? 'Team Leader'
                            : 'Team Member'}
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${badgeCls}`}>
                      {p.replacementStatus === 'replaced'
                        ? 'Replaced & Confirmed'
                        : isAttending
                          ? 'Confirmed Attending'
                          : 'Not Attending'}
                    </span>
                  </div>
                  {p.replacementStatus === 'replaced' && p.previousMemberSnapshot?.name && (
                    <div className="text-[11px] text-[#475569] pt-2 border-t border-[#223668]/10">
                      Replaced former member: <strong>{p.previousMemberSnapshot.name}</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Case B: Actionable RSVP Form (Round 1 or First-Time Submission in Round 2/3 before Deadline) */}
      {permissions.isInitiated && !permissions.hasSubmitted && (
        <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          {!permissions.canSubmitInitial ? (
            <div className="p-4 rounded-xl bg-slate-100 border border-slate-300 text-xs text-slate-700 font-semibold flex items-center gap-2">
              <Lock size={16} />
              <span>
                {!deadlines.isSubmissionWindowActive
                  ? 'RSVP window is currently closed. Submissions are only accepted within the configured Jan 25 – Feb 2, 2027 IST window.'
                  : 'This registration is ineligible for RSVP submission.'}
              </span>
            </div>
          ) : !reviewStep ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#223668]/12">
                <div>
                  <h3 className="text-base font-extrabold text-[#223668]">
                    Step 1: Participant Attendance Confirmation
                  </h3>
                  <p className="text-xs text-[#64748b]">
                    Select final attendance for every registered participant. Team Leaders must confirm themselves and cannot self-replace.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-[#223668]">
                  Min Required: {registration.minSize} Participant(s)
                </span>
              </div>

              <div className="space-y-3">
                {participants.map((p) => {
                  const snap = p.currentMemberSnapshot || {};
                  const isLeaderOrSolo = p.participantRole === 'leader' || p.participantRole === 'solo';
                  const currentDecision = decisions[p.participantId] || {};

                  return (
                    <div
                      key={p.participantId}
                      className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#223668]">{snap.name}</span>
                            <span className="px-2 py-0.5 rounded bg-white border border-[#223668]/15 text-[10px] font-bold uppercase text-[#c88c32]">
                              {p.participantRole === 'solo'
                                ? 'Solo Participant'
                                : p.participantRole === 'leader'
                                  ? 'Team Leader'
                                  : 'Team Member'}
                            </span>
                          </div>
                          <div className="text-xs text-[#475569] font-mono mt-0.5">
                            {snap.email} &bull; {snap.mobile || '—'}
                          </div>
                        </div>

                        <div className="text-xs font-bold">
                          {currentDecision.action === 'will_attend' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200">
                              <CheckCircle2 size={13} /> Will Attend
                            </span>
                          )}
                          {currentDecision.action === 'will_not_attend' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border bg-red-50 text-red-700 border-red-200">
                              <XCircle size={13} /> Will Not Attend
                            </span>
                          )}
                          {currentDecision.action === 'replace' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border bg-blue-50 text-blue-700 border-blue-200">
                              <RefreshCw size={13} /> Replaced with {currentDecision.replacement?.name}
                            </span>
                          )}
                          {!currentDecision.action && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border bg-amber-50 text-amber-800 border-amber-200">
                              <Clock size={13} /> Selection Required
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectAction(p, 'will_attend')}
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${
                            currentDecision.action === 'will_attend'
                              ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                              : 'bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50'
                          }`}
                        >
                          <UserCheck size={14} />
                          <span>Will Attend</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSelectAction(p, 'will_not_attend')}
                          className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${
                            currentDecision.action === 'will_not_attend'
                              ? 'bg-red-600 text-white border-red-700 shadow-xs'
                              : 'bg-white text-red-700 border-red-300 hover:bg-red-50'
                          }`}
                        >
                          <UserMinus size={14} />
                          <span>Will Not Attend</span>
                        </button>

                        {!isLeaderOrSolo && (
                          <button
                            type="button"
                            onClick={() => handleSelectAction(p, 'replace')}
                            className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${
                              currentDecision.action === 'replace'
                                ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                                : 'bg-white text-blue-700 border-blue-300 hover:bg-blue-50'
                            }`}
                          >
                            <UserPlus size={14} />
                            <span>
                              {currentDecision.action === 'replace'
                                ? 'Edit Replacement Member'
                                : 'Replace Team Member'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {reviewStats.willFlagForReview && reviewStats.allChosen && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-900">
                  <AlertTriangle size={16} className="text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <strong>Eligibility Notice:</strong>
                    {reviewStats.issues.map((msg, i) => (
                      <p key={i}>{msg}</p>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={!reviewStats.allChosen}
                  onClick={() => setReviewStep(true)}
                  className="px-6 py-3 rounded-xl bg-[#223668] hover:bg-[#16254b] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Continue to RSVP Review &amp; Submit &rarr;
                </button>
              </div>
            </>
          ) : (
            /* Final Review Screen + Declaration */
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#223668]/12">
                <h3 className="text-base font-extrabold text-[#223668]">
                  Step 2: Final RSVP Review &amp; Declaration
                </h3>
                <button
                  type="button"
                  onClick={() => setReviewStep(false)}
                  className="text-xs font-bold text-[#176b9b] underline cursor-pointer"
                >
                  &larr; Modify Selections
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="font-bold uppercase text-emerald-800 mb-2">
                    Confirmed Attending ({reviewStats.confirmed.length})
                  </div>
                  <ul className="space-y-1 text-emerald-950">
                    {reviewStats.confirmed.map((item) => (
                      <li key={item.participantId}>
                        &bull; {item.activeSnap?.name}{' '}
                        {decisions[item.participantId]?.action === 'replace' ? '(Replacement)' : ''}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200">
                  <div className="font-bold uppercase text-red-800 mb-2">
                    Not Attending ({reviewStats.notAttending.length})
                  </div>
                  {reviewStats.notAttending.length === 0 ? (
                    <span className="text-red-700/80">None</span>
                  ) : (
                    <ul className="space-y-1 text-red-950">
                      {reviewStats.notAttending.map((item) => (
                        <li key={item.participantId}>&bull; {item.activeSnap?.name}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                  <div className="font-bold uppercase text-blue-800 mb-2">
                    Replaced Members ({reviewStats.replaced.length})
                  </div>
                  {reviewStats.replaced.length === 0 ? (
                    <span className="text-blue-700/80">None</span>
                  ) : (
                    <ul className="space-y-1 text-blue-950">
                      {reviewStats.replaced.map((item) => (
                        <li key={item.participantId}>
                          &bull; {item.currentMemberSnapshot?.name} &rarr; <strong>{item.activeSnap?.name}</strong>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/20">
                <label className="flex items-start gap-3 cursor-pointer text-xs leading-relaxed text-[#1e293b]">
                  <input
                    type="checkbox"
                    checked={declarationAccepted}
                    onChange={(e) => setDeclarationAccepted(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-[#223668] text-[#223668] cursor-pointer shrink-0"
                  />
                  <span className="font-medium">{DECLARATION_TEXT}</span>
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={!declarationAccepted}
                  onClick={() => setConfirmModalOpen(true)}
                  className="px-6 py-3 rounded-xl bg-[#006064] hover:bg-[#004c4f] text-white text-xs font-bold uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  Submit Final RSVP Confirmation
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Verification & History Log */}
      {verificationLogs.length > 0 && (
        <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm">
          <h3 className="text-sm font-extrabold text-[#223668] uppercase tracking-wider flex items-center gap-2 mb-3">
            <History size={16} className="text-[#c88c32]" />
            RSVP Submission &amp; Verification History
          </h3>
          <div className="space-y-2">
            {verificationLogs.map((v) => (
              <div
                key={v._id}
                className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-bold text-[#223668]">
                    Round {v.roundNumber} &bull; {String(v.verificationStatus || '').toUpperCase()}
                  </span>
                  <p className="text-[#475569]">{v.notes}</p>
                </div>
                <span className="font-mono text-[11px] text-[#64748b] shrink-0">
                  {new Date(v.acknowledgedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Replace Member Modal */}
      <AnimatePresence>
        {replacingForId && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0f172a]/70 backdrop-blur-xs p-4 flex items-center justify-center"
          >
            <Motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white rounded-2xl border border-[#223668]/20 shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
            >
              <div className="px-5 py-4 bg-[#223668] text-white flex items-center justify-between">
                <h3 className="font-bold text-sm uppercase tracking-wider">Replace Team Member</h3>
                <button
                  type="button"
                  onClick={() => setReplacingForId(null)}
                  className="p-1 rounded hover:bg-white/15 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSaveReplacement} className="p-5 space-y-3.5 overflow-y-auto">
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">
                    Replacement Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={replacementForm.name}
                    onChange={(e) => setReplacementForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">
                      Replacement Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={replacementForm.email}
                      onChange={(e) => setReplacementForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">
                      10-Digit Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={replacementForm.mobile}
                      onChange={(e) =>
                        setReplacementForm((p) => ({
                          ...p,
                          mobile: e.target.value.replace(/\D/g, '').slice(0, 10)
                        }))
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668]"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">
                    College / Institution *
                  </label>
                  <select
                    required
                    value={replacementForm.college}
                    onChange={(e) => setReplacementForm((p) => ({ ...p, college: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] bg-white"
                  >
                    <option value="">Select College</option>
                    {COLLEGES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                {replacementForm.college === 'OTHER' && (
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">
                      Specify Institution Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={replacementForm.customCollege}
                      onChange={(e) => setReplacementForm((p) => ({ ...p, customCollege: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668]"
                    />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">Course *</label>
                    <select
                      required
                      value={replacementForm.course}
                      onChange={(e) => setReplacementForm((p) => ({ ...p, course: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] bg-white"
                    >
                      <option value="">Select Course</option>
                      {COURSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">Year *</label>
                    <select
                      required
                      value={replacementForm.year}
                      onChange={(e) => setReplacementForm((p) => ({ ...p, year: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] bg-white"
                    >
                      <option value="">Select Year</option>
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-[#223668]/10">
                  <button
                    type="button"
                    onClick={() => setReplacingForId(null)}
                    className="px-4 py-2 rounded-lg border border-[#223668]/20 text-xs font-bold text-[#64748b] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Apply Replacement
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* Final Confirmation Modal */}
      <AnimatePresence>
        {confirmModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0f172a]/70 backdrop-blur-xs p-4 flex items-center justify-center"
          >
            <Motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white rounded-2xl border border-[#223668]/20 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#223668] text-[#dec8a0] flex items-center justify-center shrink-0">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#223668] text-base">Confirm Final RSVP Submission</h3>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                    Once submitted, your attendance responses and team composition for <strong>{registration.teamId}</strong> will be locked and sent for official attendance sheet preparation.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#223668]/20 text-xs font-bold text-[#64748b] cursor-pointer"
                >
                  Review Again
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleFinalSubmit}
                  className="px-5 py-2.5 rounded-lg bg-[#006064] hover:bg-[#004c4f] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  <span>Confirm &amp; Lock RSVP</span>
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
