const jwt = require('jsonwebtoken');
const { EVENT_SIZE_LIMITS, getEventDisplay } = require('./mailer');

const RSVP_CAMPAIGN_MIN_IST = '2027-01-25T00:00:00+05:30';
const RSVP_CAMPAIGN_MAX_IST = '2027-02-02T23:59:59+05:30';
const DEFAULT_TEAM_MOD_DEADLINE_IST = '2027-01-24T23:59:59+05:30';
const DEFAULT_COORDINATOR_CUTOFF_IST = '2027-02-06T23:59:59+05:30';

const RSVP_MIN_MS = new Date(RSVP_CAMPAIGN_MIN_IST).getTime();
const RSVP_MAX_MS = new Date(RSVP_CAMPAIGN_MAX_IST).getTime();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

const isSoloEvent = (eventId) => {
  const limits = EVENT_SIZE_LIMITS[eventId];
  return Array.isArray(limits) && limits[1] === 1;
};

const parseIstDateSafe = (value, fallbackIso) => {
  const parsed = value ? new Date(value) : null;
  if (parsed && !Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  return new Date(fallbackIso);
};

/**
 * Clamp and verify that any RSVP campaign or submission timestamp lies strictly inside
 * 25 Jan 2027 00:00:00 IST through 2 Feb 2027 23:59:59 IST.
 */
const isWithinPermittedRsvpPeriod = (dateInput) => {
  const ms = new Date(dateInput).getTime();
  if (Number.isNaN(ms)) return false;
  return ms >= RSVP_MIN_MS && ms <= RSVP_MAX_MS;
};

/**
 * Compute authoritative backend RSVP campaign dates & deadline state from SiteSetting.
 */
const resolveRsvpDeadlines = (settings = {}, nowInput = new Date()) => {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  const nowMs = now.getTime();
  const cfg = settings?.rsvpConfig || {};

  let campaignStart = parseIstDateSafe(cfg.campaignStartIst, RSVP_CAMPAIGN_MIN_IST);
  let campaignEnd = parseIstDateSafe(cfg.campaignEndIst, RSVP_CAMPAIGN_MAX_IST);
  let submissionDeadline = parseIstDateSafe(cfg.submissionDeadlineIst, RSVP_CAMPAIGN_MAX_IST);

  if (campaignStart.getTime() < RSVP_MIN_MS) campaignStart = new Date(RSVP_MIN_MS);
  if (campaignStart.getTime() > RSVP_MAX_MS) campaignStart = new Date(RSVP_MIN_MS);
  if (campaignEnd.getTime() > RSVP_MAX_MS) campaignEnd = new Date(RSVP_MAX_MS);
  if (campaignEnd.getTime() < campaignStart.getTime()) campaignEnd = new Date(RSVP_MAX_MS);
  if (submissionDeadline.getTime() > RSVP_MAX_MS) submissionDeadline = new Date(RSVP_MAX_MS);
  if (submissionDeadline.getTime() < campaignStart.getTime()) submissionDeadline = campaignEnd;

  const teamModDeadline = parseIstDateSafe(cfg.teamModificationDeadlineIst, DEFAULT_TEAM_MOD_DEADLINE_IST);
  const coordinatorCutoff = parseIstDateSafe(cfg.coordinatorAccessCutoffIst, DEFAULT_COORDINATOR_CUTOFF_IST);

  const isCampaignWindowActive = nowMs >= campaignStart.getTime() && nowMs <= campaignEnd.getTime();
  const isSubmissionWindowActive = nowMs >= campaignStart.getTime() && nowMs <= submissionDeadline.getTime();
  const isBeforeSubmissionDeadline = nowMs <= submissionDeadline.getTime();
  const isTeamModDeadlinePassed = nowMs > teamModDeadline.getTime();

  return {
    now,
    minPermittedIst: RSVP_CAMPAIGN_MIN_IST,
    maxPermittedIst: RSVP_CAMPAIGN_MAX_IST,
    campaignStart,
    campaignEnd,
    submissionDeadline,
    teamModificationDeadline: teamModDeadline,
    coordinatorAccessCutoff: coordinatorCutoff,
    isCampaignWindowActive,
    isSubmissionWindowActive,
    isBeforeSubmissionDeadline,
    isTeamModDeadlinePassed,
    roundSchedules: {
      round1DateIst: cfg.round1DateIst || '2027-01-25',
      round2DateIst: cfg.round2DateIst || '2027-01-29',
      round3DateIst: cfg.round3DateIst || '2027-02-02'
    }
  };
};

/**
 * Create a time-limited, HMAC-signed JWT token embedded in RSVP email action buttons.
 * NEVER triggers a mutation on GET — only hints participantId/action to the authenticated RSVP screen.
 */
const signRsvpActionToken = ({
  registrationId,
  teamId,
  leaderEmail,
  participantId,
  action,
  roundNumber
}) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is required to sign RSVP action links');

  return jwt.sign(
    {
      purpose: 'rsvp_email_action',
      registrationId: String(registrationId),
      teamId: String(teamId),
      leaderEmail: String(leaderEmail || '').trim().toLowerCase(),
      participantId: String(participantId),
      action: String(action),
      roundNumber: Number(roundNumber || 1)
    },
    secret,
    { algorithm: 'HS256', expiresIn: '10d' }
  );
};

const verifyRsvpActionToken = (token) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !token || typeof token !== 'string') return null;
  try {
    const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (decoded?.purpose !== 'rsvp_email_action') return null;
    return decoded;
  } catch {
    return null;
  }
};

/**
 * Construct canonical initial participant response items directly from an EventTeam registration.
 */
const buildInitialParticipantResponses = (teamDoc) => {
  const solo = isSoloEvent(teamDoc?.event);
  const responses = [
    {
      participantId: 'LEADER',
      participantRole: solo ? 'solo' : 'leader',
      originalParticipantId: 'LEADER',
      currentParticipantId: 'LEADER',
      attendanceStatus: 'pending',
      replacementStatus: 'none',
      previousMemberSnapshot: null,
      currentMemberSnapshot: {
        participantId: 'LEADER',
        name: teamDoc?.leader?.name || '',
        email: (teamDoc?.leader?.email || '').toLowerCase(),
        mobile: teamDoc?.leader?.mobile || '',
        college: teamDoc?.college || '',
        course: teamDoc?.course || '',
        year: teamDoc?.year || '',
        branch: teamDoc?.branch || ''
      },
      confirmedAt: null
    }
  ];

  const members = Array.isArray(teamDoc?.members) ? teamDoc.members : [];
  members.forEach((m, idx) => {
    const pId = m.memberId || m._id?.toString?.() || `MEMBER_${idx + 2}`;
    responses.push({
      participantId: pId,
      participantRole: 'member',
      originalParticipantId: pId,
      currentParticipantId: pId,
      attendanceStatus: 'pending',
      replacementStatus: 'none',
      previousMemberSnapshot: null,
      currentMemberSnapshot: {
        participantId: pId,
        name: m.name || '',
        email: (m.email || '').toLowerCase(),
        mobile: m.mobile || '',
        college: m.college || teamDoc?.college || '',
        course: m.course || teamDoc?.course || '',
        year: m.year || teamDoc?.year || '',
        branch: teamDoc?.branch || ''
      },
      confirmedAt: null
    });
  });

  return responses;
};

/**
 * Synchronize unsubmitted RSVPRecord participantResponses whenever an EventTeam's members
 * are edited or removed prior to RSVP submission.
 */
const syncRsvpRosterWithTeam = (rsvpDoc, teamDoc) => {
  if (!rsvpDoc || rsvpDoc.initialSubmittedAt) return false;
  rsvpDoc.participantResponses = buildInitialParticipantResponses(teamDoc);
  rsvpDoc.confirmedParticipantCount = 0;
  rsvpDoc.notAttendingCount = 0;
  rsvpDoc.replacementCount = 0;
  return true;
};

/**
 * Evaluate team RSVP counts & minimum team-size eligibility cleanly.
 */
const evaluateTeamEligibility = ({ eventId, participantResponses = [], teamStatus = 'pending' }) => {
  const limits = EVENT_SIZE_LIMITS[eventId] || [1, 4];
  const minSize = limits[0];
  const maxSize = limits[1];
  const eventName = getEventDisplay(eventId);

  let confirmedParticipantCount = 0;
  let notAttendingCount = 0;
  let replacementCount = 0;
  let leaderAttending = null;

  for (const p of participantResponses) {
    if (p.attendanceStatus === 'will_attend') {
      confirmedParticipantCount += 1;
      if (p.participantRole === 'leader' || p.participantRole === 'solo') {
        leaderAttending = true;
      }
    } else if (p.attendanceStatus === 'will_not_attend') {
      notAttendingCount += 1;
      if (p.participantRole === 'leader' || p.participantRole === 'solo') {
        leaderAttending = false;
      }
    }
    if (p.replacementStatus === 'replaced') {
      replacementCount += 1;
    }
  }

  const reasons = [];
  if (teamStatus === 'rejected') {
    reasons.push('Registration status is Rejected.');
  }
  if (leaderAttending === false) {
    reasons.push(
      'Team leader selected "Will Not Attend". Leadership transfer or event eligibility clarification requires Admin review.'
    );
  }
  if (confirmedParticipantCount < minSize) {
    reasons.push(
      `Confirmed participant count (${confirmedParticipantCount}) is below the minimum required team size (${minSize}) for ${eventName}.`
    );
  }
  if (confirmedParticipantCount > maxSize) {
    reasons.push(
      `Confirmed participant count (${confirmedParticipantCount}) exceeds the maximum allowed size (${maxSize}) for ${eventName}.`
    );
  }

  let eligibilityStatus = 'eligible';
  if (teamStatus === 'rejected') {
    eligibilityStatus = 'ineligible';
  } else if (reasons.length > 0) {
    eligibilityStatus = 'requires_admin_review';
  }

  return {
    minSize,
    maxSize,
    confirmedParticipantCount,
    notAttendingCount,
    replacementCount,
    eligibilityStatus,
    adminReviewReasons: reasons
  };
};

/**
 * Resolve friendly Student Dashboard RSVP status label matching Section 10.2 & 24.
 */
const computeStudentDisplayRsvpStatus = ({ rsvpRecord, settings, now = new Date() }) => {
  const deadlines = resolveRsvpDeadlines(settings, now);
  const rec = rsvpRecord;

  if (!rec || rec.currentRound === 0 || rec.status === 'not_initiated') {
    if (now.getTime() > deadlines.submissionDeadline.getTime()) {
      return { code: 'closed', label: 'RSVP Closed', tone: 'grey' };
    }
    return { code: 'not_initiated', label: 'Not Initiated', tone: 'grey' };
  }

  if (rec.initialSubmittedAt) {
    if (rec.eligibilityStatus === 'requires_admin_review' || rec.status === 'verification_pending') {
      return { code: 'verification_pending', label: 'Verification Pending', tone: 'amber' };
    }
    if (rec.status === 'verified') {
      return { code: 'verified', label: 'Verification Completed', tone: 'green' };
    }
    return { code: 'submitted', label: 'RSVP Submitted', tone: 'green' };
  }

  if (now.getTime() > deadlines.submissionDeadline.getTime() || rec.status === 'closed') {
    return { code: 'closed', label: 'RSVP Closed', tone: 'grey' };
  }

  if (rec.status === 'in_progress') {
    return { code: 'in_progress', label: 'In Progress', tone: 'amber' };
  }

  return { code: 'awaiting_response', label: 'Awaiting Response', tone: 'amber' };
};

/**
 * Strictly validate full participant fields for Student Team Edit & RSVP Replacement.
 */
const validateParticipantFields = (input = {}, { label = 'Participant' } = {}) => {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const mobile = String(input.mobile || '').trim();
  const rawCollege = typeof input.college === 'string' ? input.college.trim() : '';
  const customCollege = typeof input.customCollege === 'string' ? input.customCollege.trim() : '';
  const resolvedCollege = rawCollege === 'OTHER' ? customCollege : rawCollege;
  const course = typeof input.course === 'string' ? input.course.trim() : '';
  const year = typeof input.year === 'string' ? input.year.trim() : '';

  if (!name || name.length < 2) {
    return { ok: false, field: 'name', message: `${label} full name is required (min 2 characters).` };
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return { ok: false, field: 'email', message: `Valid ${label} email address is required.` };
  }
  if (!mobile || !PHONE_REGEX.test(mobile)) {
    return { ok: false, field: 'mobile', message: `Valid 10-digit Indian mobile number is required for ${label}.` };
  }
  if (!resolvedCollege) {
    return { ok: false, field: 'college', message: `${label} college / institution is required.` };
  }
  if (!course) {
    return { ok: false, field: 'course', message: `${label} course is required.` };
  }
  if (!year) {
    return { ok: false, field: 'year', message: `${label} academic year is required.` };
  }

  return {
    ok: true,
    cleaned: {
      name: name.slice(0, 120),
      email: email.slice(0, 180),
      mobile,
      college: resolvedCollege.slice(0, 180),
      course: course.slice(0, 80),
      year: year.slice(0, 40)
    }
  };
};

module.exports = {
  RSVP_CAMPAIGN_MIN_IST,
  RSVP_CAMPAIGN_MAX_IST,
  RSVP_MIN_MS,
  RSVP_MAX_MS,
  EMAIL_REGEX,
  PHONE_REGEX,
  isSoloEvent,
  isWithinPermittedRsvpPeriod,
  resolveRsvpDeadlines,
  signRsvpActionToken,
  verifyRsvpActionToken,
  buildInitialParticipantResponses,
  syncRsvpRosterWithTeam,
  evaluateTeamEligibility,
  computeStudentDisplayRsvpStatus,
  validateParticipantFields
};
