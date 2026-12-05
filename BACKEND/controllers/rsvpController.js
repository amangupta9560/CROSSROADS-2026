const crypto = require('crypto');
const mongoose = require('mongoose');
const EventTeam = require('../models/EventTeam');
const RSVPRecord = require('../models/RSVPRecord');
const RSVPCampaign = require('../models/RSVPCampaign');
const RSVPDeliveryLog = require('../models/RSVPDeliveryLog');
const RSVPVerificationLog = require('../models/RSVPVerificationLog');
const TeamModificationLog = require('../models/TeamModificationLog');
const EventAttendanceSnapshot = require('../models/EventAttendanceSnapshot');
const Announcement = require('../models/Announcement');
const SiteSetting = require('../models/SiteSetting');
const { authorizeStudentRegistration } = require('../middleware/studentAuth');
const { resolveAuthorizedEvent } = require('../middleware/coordinatorAuth');
const { buildCoordinatorScopedQuery } = require('./coordinatorController');
const { validateSquadUniquenessAndCaps } = require('./eventRegisterController');
const {
  FRONTEND_URL,
  EVENT_DISPLAY_NAMES,
  EVENT_SIZE_LIMITS,
  getEventDisplay,
  formatIstDisplay,
  generateRsvpCampaignEmailHtml,
  generateRsvpConfirmationEmailHtml
} = require('../utils/mailer');
const {
  enqueueEmail,
  processSingleEmailLog,
  triggerBackgroundQueueDrain
} = require('../utils/emailWorker');
const {
  asString,
  buildRegistrationFilterQuery
} = require('../utils/queryBuilder');
const {
  ensureTeamMembersHaveStableIds,
  ensureRsvpRecordForTeam
} = require('../utils/studentProvisioning');
const {
  isSoloEvent,
  isWithinPermittedRsvpPeriod,
  resolveRsvpDeadlines,
  verifyRsvpActionToken,
  evaluateTeamEligibility,
  computeStudentDisplayRsvpStatus,
  validateParticipantFields
} = require('../utils/rsvpDomain');
const {
  evaluateTeamCampaignEligibility,
  processRsvpCampaign,
  retryFailedRsvpDeliveries,
  sendSingleTeamRsvpEmail,
  buildParticipantActionLinks
} = require('../utils/rsvpScheduler');
const { buildAttendanceDataset, loadEnrichedRsvpRows } = require('../utils/rsvpDataset');
const { buildAttendanceSheetPdf } = require('../utils/attendancePdf');
const { buildAttendanceWorkbook, buildRsvpExportWorkbook } = require('../utils/rsvpExcel');

const ensureObjectId = (id, res) => {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ msg: 'Invalid registration ID format' });
    return false;
  }
  return true;
};

const supersedeActiveSnapshotsForEvent = async (eventId, reason = '') => {
  if (!eventId) return;
  await EventAttendanceSnapshot.updateMany(
    { eventId, snapshotStatus: 'active' },
    {
      $set: {
        snapshotStatus: 'superseded',
        supersededAt: new Date(),
        supersededReason: reason || 'Attendance dataset modified'
      }
    }
  );
};

const buildRsvpConfirmationRecipients = (team, participantResponses = []) => {
  const leaderEmail = String(team?.leader?.email || '').trim().toLowerCase();
  const seen = new Set(leaderEmail ? [leaderEmail] : []);
  const ccList = [];
  for (const p of participantResponses) {
    if (p.participantRole === 'member' && p.attendanceStatus === 'will_attend') {
      const mEmail = String(p.currentMemberSnapshot?.email || '').trim().toLowerCase();
      if (mEmail && mEmail.includes('@') && !seen.has(mEmail)) {
        seen.add(mEmail);
        ccList.push(mEmail);
      }
    }
  }
  return { leaderEmail, ccList };
};

const computeDashboardRsvpStats = (rows = [], { allTeams = [], deliveryLogs = [], settings = {} } = {}) => {
  const teams = allTeams.length > 0 ? allTeams : rows.map((r) => r.team);
  let totalParticipants = 0;
  let campaignsInitiatedTeams = 0;
  let awaitingRsvp = 0;
  let completedRsvp = 0;
  let pendingVerification = 0;
  let verifiedCount = 0;
  let confirmedAttendingParticipants = 0;
  let notAttendingParticipants = 0;
  let replacedParticipants = 0;
  let requiresAdminReviewCount = 0;
  const eventMap = new Map();

  Object.keys(EVENT_DISPLAY_NAMES).forEach((evId) => {
    eventMap.set(evId, {
      eventId: evId,
      eventName: getEventDisplay(evId),
      totalTeams: 0,
      totalParticipants: 0,
      initiated: 0,
      awaiting: 0,
      completed: 0,
      pendingVerification: 0,
      confirmedParticipants: 0,
      notAttendingParticipants: 0,
      replacedParticipants: 0,
      requiresAdminReview: 0
    });
  });

  const displayMap = new Map();
  rows.forEach(({ team, rsvp }) => {
    const teamSize = Number(team.teamSize) || 1;
    totalParticipants += teamSize;
    const display = computeStudentDisplayRsvpStatus({ rsvpRecord: rsvp, settings });
    displayMap.set(team._id.toString(), display);

    const bucket = eventMap.get(team.event) || {
      eventId: team.event,
      eventName: getEventDisplay(team.event),
      totalTeams: 0,
      totalParticipants: 0,
      initiated: 0,
      awaiting: 0,
      completed: 0,
      pendingVerification: 0,
      confirmedParticipants: 0,
      notAttendingParticipants: 0,
      replacedParticipants: 0,
      requiresAdminReview: 0
    };
    eventMap.set(team.event, bucket);

    bucket.totalTeams += 1;
    bucket.totalParticipants += teamSize;

    const isInitiated = Boolean(rsvp && rsvp.currentRound >= 1);
    const hasSubmitted = Boolean(rsvp && rsvp.initialSubmittedAt);

    if (isInitiated) {
      campaignsInitiatedTeams += 1;
      bucket.initiated += 1;
    }

    if (hasSubmitted) {
      completedRsvp += 1;
      bucket.completed += 1;
      confirmedAttendingParticipants += rsvp.confirmedParticipantCount || 0;
      notAttendingParticipants += rsvp.notAttendingCount || 0;
      replacedParticipants += rsvp.replacementCount || 0;
      bucket.confirmedParticipants += rsvp.confirmedParticipantCount || 0;
      bucket.notAttendingParticipants += rsvp.notAttendingCount || 0;
      bucket.replacedParticipants += rsvp.replacementCount || 0;

      if (rsvp.status === 'verification_pending' || display.code === 'verification_pending') {
        pendingVerification += 1;
        bucket.pendingVerification += 1;
      }
      if (rsvp.status === 'verified') {
        verifiedCount += 1;
      }
      if (rsvp.eligibilityStatus === 'requires_admin_review') {
        requiresAdminReviewCount += 1;
        bucket.requiresAdminReview += 1;
      }
    } else if (isInitiated) {
      awaitingRsvp += 1;
      bucket.awaiting += 1;
    }
  });

  const emailStats = { total: 0, sent: 0, queued: 0, failed: 0 };
  deliveryLogs.forEach((d) => {
    emailStats.total += 1;
    if (d.deliveryStatus === 'sent') emailStats.sent += 1;
    else if (d.deliveryStatus === 'queued' || d.deliveryStatus === 'sending') emailStats.queued += 1;
    else if (d.deliveryStatus === 'failed') emailStats.failed += 1;
  });

  const denom = teams.length > 0 ? teams.length : 1;
  const rsvpCompletionPercentage = Number(((completedRsvp / denom) * 100).toFixed(1));

  return {
    overview: {
      totalRegisteredTeams: teams.length,
      totalRegisteredParticipants: totalParticipants,
      rsvpCampaignsInitiated: campaignsInitiatedTeams,
      teamsAwaitingRsvp: awaitingRsvp,
      teamsWithCompletedRsvp: completedRsvp,
      teamsPendingVerification: pendingVerification,
      teamsVerified: verifiedCount,
      confirmedAttendingParticipants,
      participantsNotAttending: notAttendingParticipants,
      replacedParticipants,
      teamsRequiringAdminReview: requiresAdminReviewCount,
      rsvpCompletionPercentage,
      emailDeliveryStats: emailStats
    },
    eventWise: Array.from(eventMap.values()).filter((e) => e.totalTeams > 0),
    displayMap
  };
};

const filterJoinedRsvpRows = (rows = [], filters = {}, settings = {}) => {
  const safe = filters && typeof filters === 'object' ? filters : {};
  const rsvpStatusFilter = asString(safe.rsvpStatus) || 'all';
  const rsvpRoundFilter = asString(safe.rsvpRound) || 'all';
  const attendanceFilter = asString(safe.attendanceStatus) || 'all';
  const eligibilityFilter = asString(safe.eligibilityStatus) || 'all';
  const emailStatusFilter = asString(safe.emailStatus) || 'all';

  return rows.filter(({ team, rsvp }) => {
    const display = computeStudentDisplayRsvpStatus({ rsvpRecord: rsvp, settings });

    if (rsvpStatusFilter !== 'all') {
      if (display.code !== rsvpStatusFilter && rsvp?.status !== rsvpStatusFilter) return false;
    }
    if (rsvpRoundFilter !== 'all') {
      const targetRound = Number(rsvpRoundFilter);
      if ((rsvp?.currentRound || 0) !== targetRound) return false;
    }
    if (eligibilityFilter !== 'all') {
      const currentElig = rsvp?.eligibilityStatus || 'pending_evaluation';
      if (currentElig !== eligibilityFilter) return false;
    }
    if (emailStatusFilter !== 'all') {
      const mailSt = rsvp?.lastEmailStatus || 'not_sent';
      if (mailSt !== emailStatusFilter) return false;
    }
    if (attendanceFilter !== 'all') {
      const responses = Array.isArray(rsvp?.participantResponses) ? rsvp.participantResponses : [];
      if (attendanceFilter === 'has_confirmed' && (rsvp?.confirmedParticipantCount || 0) === 0) return false;
      if (attendanceFilter === 'has_not_attending' && (rsvp?.notAttendingCount || 0) === 0) return false;
      if (attendanceFilter === 'has_replacements' && (rsvp?.replacementCount || 0) === 0) return false;
      if (
        attendanceFilter === 'all_confirmed' &&
        (responses.length === 0 || !responses.every((p) => p.attendanceStatus === 'will_attend'))
      ) {
        return false;
      }
    }

    return true;
  });
};

const formatAdminRsvpRow = ({ team, rsvp }, settings = {}) => {
  const display = computeStudentDisplayRsvpStatus({ rsvpRecord: rsvp, settings });
  return {
    _id: team._id.toString(),
    teamId: team.teamId,
    teamName: team.teamName,
    event: team.event,
    eventName: getEventDisplay(team.event),
    isSolo: isSoloEvent(team.event),
    leaderName: team.leader?.name || '',
    leaderEmail: team.leader?.email || '',
    leaderMobile: team.leader?.mobile || '',
    college: team.college || '',
    branch: team.branch || '',
    year: team.year || '',
    regStatus: team.status || 'pending',
    registeredParticipantCount: team.teamSize || 1,
    confirmedParticipantCount: rsvp?.confirmedParticipantCount || 0,
    notAttendingCount: rsvp?.notAttendingCount || 0,
    replacementCount: rsvp?.replacementCount || 0,
    currentRound: rsvp?.currentRound || 0,
    rsvpStatus: display.code,
    rsvpStatusLabel: display.label,
    rsvpStatusTone: display.tone,
    eligibilityStatus: rsvp?.eligibilityStatus || 'pending_evaluation',
    adminReviewReasons: rsvp?.adminReviewReasons || [],
    lastEmailStatus: rsvp?.lastEmailStatus || 'not_sent',
    lastEmailSentAt: rsvp?.lastEmailSentAt || null,
    lastResponseAt: rsvp?.lastResponseAt || rsvp?.submittedAt || null,
    initialSubmittedAt: rsvp?.initialSubmittedAt || null,
    participantResponses: rsvp?.participantResponses || [],
    appliedAt: team.appliedAt
  };
};

// ============================================================================
// STUDENT RSVP ENDPOINTS
// ============================================================================

const getStudentRsvpDetails = async (req, res) => {
  try {
    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    await ensureTeamMembersHaveStableIds(team);
    const rsvpRecord = await ensureRsvpRecordForTeam(team, req.student.id);
    const settings = await SiteSetting.getSettings();
    const deadlines = resolveRsvpDeadlines(settings);
    const displayStatus = computeStudentDisplayRsvpStatus({ rsvpRecord, settings });

    let emailPreselection = null;
    const rawToken = typeof req.query?.rsvpToken === 'string' ? req.query.rsvpToken.trim() : '';
    if (rawToken) {
      const decoded = verifyRsvpActionToken(rawToken);
      if (
        decoded &&
        decoded.registrationId === team._id.toString() &&
        decoded.leaderEmail === req.student.email
      ) {
        emailPreselection = {
          participantId: decoded.participantId,
          action: decoded.action,
          roundNumber: decoded.roundNumber
        };
      }
    }

    const [minSize, maxSize] = EVENT_SIZE_LIMITS[team.event] || [1, 4];
    const isInitiated = rsvpRecord.currentRound >= 1;
    const hasSubmitted = Boolean(rsvpRecord.initialSubmittedAt);
    const withinWindow = deadlines.isSubmissionWindowActive;
    const canSubmitInitial = isInitiated && !hasSubmitted && withinWindow && team.status !== 'rejected';
    const canAcknowledgeRound =
      isInitiated &&
      hasSubmitted &&
      deadlines.isBeforeSubmissionDeadline &&
      team.status !== 'rejected' &&
      rsvpRecord.currentRound >= 2;

    const [verificationLogs, modificationLogs] = await Promise.all([
      RSVPVerificationLog.find({ registrationId: team._id }).sort({ acknowledgedAt: -1 }).limit(20).lean(),
      TeamModificationLog.find({ registrationId: team._id })
        .sort({ modifiedAt: -1 })
        .limit(20)
        .select('participantId modificationType previousData updatedData modificationReason modifiedAt modifiedByRole')
        .lean()
    ]);

    return res.json({
      registration: {
        _id: team._id.toString(),
        teamId: team.teamId,
        teamName: team.teamName,
        event: team.event,
        eventName: getEventDisplay(team.event),
        isSolo: isSoloEvent(team.event),
        teamSize: team.teamSize,
        minSize,
        maxSize,
        status: team.status || 'pending',
        leader: team.leader,
        college: team.college,
        course: team.course || '',
        branch: team.branch,
        year: team.year
      },
      rsvp: {
        ...rsvpRecord.toObject(),
        displayStatus
      },
      deadlines: {
        campaignStart: deadlines.campaignStart,
        campaignEnd: deadlines.campaignEnd,
        submissionDeadline: deadlines.submissionDeadline,
        isCampaignWindowActive: deadlines.isCampaignWindowActive,
        isSubmissionWindowActive: deadlines.isSubmissionWindowActive,
        isBeforeSubmissionDeadline: deadlines.isBeforeSubmissionDeadline
      },
      permissions: {
        isInitiated,
        hasSubmitted,
        canSubmitInitial,
        canAcknowledgeRound
      },
      emailPreselection,
      verificationLogs,
      modificationLogs
    });
  } catch (err) {
    console.error('[Get Student RSVP Error]', err);
    return res.status(500).json({ msg: 'Failed to load RSVP details' });
  }
};

const submitStudentRsvp = async (req, res, { _nowOverride = null } = {}) => {
  try {
    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    await ensureTeamMembersHaveStableIds(team);
    const existingRsvp = await ensureRsvpRecordForTeam(team, req.student.id);
    const settings = await SiteSetting.getSettings();
    const now = _nowOverride instanceof Date ? _nowOverride : new Date();
    const deadlines = resolveRsvpDeadlines(settings, now);

    const { responses = [], declarationAccepted = false, idempotencyKey = '' } = req.body || {};
    const cleanKey = typeof idempotencyKey === 'string' ? idempotencyKey.trim().slice(0, 120) : '';

    // Idempotent replay protection
    if (
      existingRsvp.initialSubmittedAt &&
      cleanKey &&
      existingRsvp.submissionIdempotencyKey &&
      existingRsvp.submissionIdempotencyKey === cleanKey
    ) {
      return res.status(200).json({
        success: true,
        idempotentReplay: true,
        msg: 'RSVP response was already recorded.',
        rsvp: existingRsvp
      });
    }

    if (existingRsvp.initialSubmittedAt) {
      return res.status(409).json({
        code: 'RSVP_ALREADY_LOCKED',
        msg: 'Initial RSVP has already been submitted and locked. Only verification acknowledgment is permitted.'
      });
    }

    if ((existingRsvp.currentRound || 0) < 1) {
      return res.status(403).json({
        code: 'RSVP_NOT_INITIATED',
        msg: 'Attendance confirmation has not started yet for this registration.'
      });
    }

    if (now.getTime() < deadlines.campaignStart.getTime()) {
      return res.status(403).json({
        code: 'RSVP_WINDOW_NOT_OPEN',
        msg: `RSVP submissions open on ${formatIstDisplay(deadlines.campaignStart)}.`
      });
    }

    if (now.getTime() > deadlines.submissionDeadline.getTime()) {
      return res.status(403).json({
        code: 'RSVP_DEADLINE_PASSED',
        msg: 'RSVP submission deadline has closed. Student-side modifications are disabled.'
      });
    }

    if (team.status === 'rejected') {
      return res.status(403).json({ msg: 'Rejected registrations cannot submit attendance confirmation.' });
    }

    if (declarationAccepted !== true) {
      return res.status(400).json({ msg: 'You must accept the attendance confirmation declaration before submitting.' });
    }

    if (!Array.isArray(responses) || responses.length === 0) {
      return res.status(400).json({ msg: 'Attendance responses for every participant are required.' });
    }

    const inputByParticipantId = new Map();
    responses.forEach((item) => {
      if (item?.participantId) {
        inputByParticipantId.set(String(item.participantId).trim(), item);
      }
    });

    const baselineParticipants = existingRsvp.participantResponses || [];
    if (baselineParticipants.length === 0) {
      return res.status(400).json({ msg: 'No participants registered on team record.' });
    }

    const updatedResponses = [];
    const replacementAuditEntries = [];
    const teamMembersCopy = team.members.map((m) => ({
      memberId: m.memberId || m._id?.toString?.(),
      name: m.name,
      email: m.email,
      mobile: m.mobile,
      college: m.college || team.college || '',
      course: m.course || team.course || '',
      year: m.year || team.year || ''
    }));
    const activeMembersForUniqueness = [];

    for (const baseP of baselineParticipants) {
      const decision = inputByParticipantId.get(baseP.participantId);
      if (!decision || !['will_attend', 'will_not_attend', 'replace'].includes(decision.action)) {
        return res.status(400).json({
          msg: `Please select an attendance decision for ${baseP.currentMemberSnapshot?.name || baseP.participantId}.`
        });
      }

      const isLeaderOrSolo = baseP.participantRole === 'leader' || baseP.participantRole === 'solo';
      if (isLeaderOrSolo && decision.action === 'replace') {
        return res.status(403).json({
          msg: 'Team leader cannot replace themselves through the RSVP workflow.'
        });
      }

      if (decision.action === 'will_attend') {
        updatedResponses.push({
          ...baseP.toObject(),
          attendanceStatus: 'will_attend',
          replacementStatus: 'none',
          confirmedAt: now
        });
        if (!isLeaderOrSolo) {
          const matchedM = teamMembersCopy.find((m) => m.memberId === baseP.participantId);
          if (matchedM) activeMembersForUniqueness.push(matchedM);
        }
      } else if (decision.action === 'will_not_attend') {
        updatedResponses.push({
          ...baseP.toObject(),
          attendanceStatus: 'will_not_attend',
          replacementStatus: 'none',
          confirmedAt: now
        });
      } else {
        // Replacement flow for ordinary member
        const check = validateParticipantFields(decision.replacement || {}, {
          label: `Replacement for ${baseP.currentMemberSnapshot?.name || 'Member'}`
        });
        if (!check.ok) {
          return res.status(400).json({
            participantId: baseP.participantId,
            field: check.field,
            msg: check.message
          });
        }
        const cleaned = check.cleaned;
        const mIdx = teamMembersCopy.findIndex((m) => m.memberId === baseP.participantId);
        if (mIdx === -1) {
          return res.status(400).json({ msg: `Member record ${baseP.participantId} mismatch.` });
        }

        const newMemberId = `MBR-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
        const prevSnap = {
          ...(baseP.currentMemberSnapshot?.toObject ? baseP.currentMemberSnapshot.toObject() : baseP.currentMemberSnapshot),
          participantId: baseP.participantId
        };
        const newSnap = {
          participantId: newMemberId,
          name: cleaned.name,
          email: cleaned.email,
          mobile: cleaned.mobile,
          college: cleaned.college,
          course: cleaned.course,
          year: cleaned.year,
          branch: team.branch || ''
        };

        teamMembersCopy[mIdx] = {
          memberId: newMemberId,
          name: cleaned.name,
          email: cleaned.email,
          mobile: cleaned.mobile,
          college: cleaned.college,
          course: cleaned.course,
          year: cleaned.year
        };
        activeMembersForUniqueness.push(teamMembersCopy[mIdx]);

        updatedResponses.push({
          participantId: baseP.participantId,
          participantRole: 'member',
          originalParticipantId: baseP.originalParticipantId,
          currentParticipantId: newMemberId,
          attendanceStatus: 'will_attend',
          replacementStatus: 'replaced',
          previousMemberSnapshot: prevSnap,
          currentMemberSnapshot: newSnap,
          confirmedAt: now
        });

        replacementAuditEntries.push({
          participantId: baseP.participantId,
          previousData: prevSnap,
          updatedData: newSnap
        });
      }
    }

    // Validate active squad & replaced members against duplicates & 2-event participant cap
    if (replacementAuditEntries.length > 0) {
      const uniqueness = await validateSquadUniquenessAndCaps({
        teamName: '',
        leaderEmail: team.leader.email,
        leaderMobile: team.leader.mobile,
        leaderWhatsapp: team.leader.whatsapp,
        event: team.event,
        members: activeMembersForUniqueness,
        excludeRegistrationId: team._id
      });
      if (!uniqueness.ok) {
        return res.status(409).json({ msg: uniqueness.message });
      }
    }

    const evalResult = evaluateTeamEligibility({
      eventId: team.event,
      participantResponses: updatedResponses,
      teamStatus: team.status
    });

    const newStatus = evalResult.eligibilityStatus === 'eligible' ? 'submitted' : 'verification_pending';

    // Atomic conditional lock prevents double submission across concurrent tabs
    const lockedRsvp = await RSVPRecord.findOneAndUpdate(
      { registrationId: team._id, initialSubmittedAt: null },
      {
        $set: {
          participantResponses: updatedResponses,
          status: newStatus,
          eligibilityStatus: evalResult.eligibilityStatus,
          adminReviewReasons: evalResult.adminReviewReasons,
          confirmedParticipantCount: evalResult.confirmedParticipantCount,
          notAttendingCount: evalResult.notAttendingCount,
          replacementCount: evalResult.replacementCount,
          submittedAt: now,
          initialSubmittedAt: now,
          lastResponseAt: now,
          lockedAt: now,
          declarationAccepted: true,
          declarationAcceptedAt: now,
          submissionIdempotencyKey: cleanKey || `auto-${now.getTime()}`
        },
        $inc: { version: 1 }
      },
      { new: true }
    );

    if (!lockedRsvp) {
      return res.status(409).json({
        code: 'RSVP_ALREADY_LOCKED',
        msg: 'RSVP submission already completed cleanly in another request.'
      });
    }

    if (replacementAuditEntries.length > 0) {
      team.members = teamMembersCopy;
      team.teamSize = 1 + teamMembersCopy.length;
      await team.save();
    }

    await supersedeActiveSnapshotsForEvent(team.event, `RSVP submitted by ${team.teamId}`);

    const auditDocs = [
      {
        registrationId: team._id,
        teamId: team.teamId,
        eventId: team.event,
        participantId: 'TEAM',
        modificationType: 'rsvp_submitted',
        previousData: null,
        updatedData: {
          confirmedParticipantCount: evalResult.confirmedParticipantCount,
          notAttendingCount: evalResult.notAttendingCount,
          replacementCount: evalResult.replacementCount,
          eligibilityStatus: evalResult.eligibilityStatus
        },
        modifiedBy: req.student.email,
        modifiedByRole: 'student_leader',
        modificationReason: `Initial RSVP submitted during Round ${lockedRsvp.currentRound}`,
        modifiedAt: now
      },
      ...replacementAuditEntries.map((rep) => ({
        registrationId: team._id,
        teamId: team.teamId,
        eventId: team.event,
        participantId: rep.participantId,
        modificationType: 'rsvp_replacement',
        previousData: rep.previousData,
        updatedData: rep.updatedData,
        modifiedBy: req.student.email,
        modifiedByRole: 'student_leader',
        modificationReason: 'Member replaced during initial RSVP submission',
        modifiedAt: now
      }))
    ];

    await Promise.all([
      TeamModificationLog.insertMany(auditDocs),
      RSVPVerificationLog.create({
        registrationId: team._id,
        teamId: team.teamId,
        eventId: team.event,
        roundNumber: lockedRsvp.currentRound || 1,
        verificationStatus: 'submitted',
        acknowledgedAt: now,
        acknowledgedByEmail: req.student.email,
        notes: 'Initial actionable RSVP submission completed and locked.'
      })
    ]);

    // Send confirmation email to leader + confirmed active members in CC
    try {
      const { leaderEmail, ccList } = buildRsvpConfirmationRecipients(team, updatedResponses);
      const html = generateRsvpConfirmationEmailHtml({
        team,
        rsvpRecord: lockedRsvp,
        isAcknowledgmentOnly: false,
        dashboardUrl: `${FRONTEND_URL}/student/dashboard?tab=rsvp&teamId=${encodeURIComponent(team.teamId)}`
      });
      await enqueueEmail(
        {
          category: 'rsvp_confirmation',
          to: [leaderEmail],
          cc: ccList,
          subject: `CROSSROADS 2k27 RSVP Confirmed – ${getEventDisplay(team.event)} (${team.teamId})`,
          html,
          teamId: team.teamId,
          teamRef: team._id,
          event: team.event
        },
        { sendImmediately: false, isManual: true }
      ).then((q) => {
        if (q?.log) {
          processSingleEmailLog(q.log).catch(() => {});
          triggerBackgroundQueueDrain();
        }
      });
    } catch (mailErr) {
      console.warn('[RSVP Confirmation Email Warning]', mailErr.message);
    }

    return res.json({
      success: true,
      msg: 'RSVP response recorded successfully.',
      rsvp: lockedRsvp,
      registration: team
    });
  } catch (err) {
    console.error('[Submit Student RSVP Error]', err);
    return res.status(500).json({ msg: 'Failed to submit RSVP confirmation' });
  }
};

const verifyStudentRsvp = async (req, res, { _nowOverride = null } = {}) => {
  try {
    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    const rsvpRecord = await RSVPRecord.findOne({ registrationId: team._id });
    if (!rsvpRecord || !rsvpRecord.initialSubmittedAt) {
      return res.status(400).json({
        msg: 'Initial RSVP has not been submitted yet. Complete attendance confirmation first.'
      });
    }

    const settings = await SiteSetting.getSettings();
    const now = _nowOverride instanceof Date ? _nowOverride : new Date();
    const deadlines = resolveRsvpDeadlines(settings, now);
    if (now.getTime() > deadlines.submissionDeadline.getTime()) {
      return res.status(403).json({ msg: 'RSVP verification deadline has passed.' });
    }

    const roundNumber = Math.max(rsvpRecord.currentRound || 2, 2);
    const nextStatus = rsvpRecord.eligibilityStatus === 'eligible' ? 'verified' : 'verification_pending';

    rsvpRecord.status = nextStatus;
    rsvpRecord.lastResponseAt = now;
    await rsvpRecord.save();

    await RSVPVerificationLog.create({
      registrationId: team._id,
      teamId: team.teamId,
      eventId: team.event,
      roundNumber,
      verificationStatus: 'acknowledged',
      acknowledgedAt: now,
      acknowledgedByEmail: req.student.email,
      notes: `Team leader acknowledged confirmed RSVP details in Round ${roundNumber} without modification.`
    });

    try {
      const { leaderEmail } = buildRsvpConfirmationRecipients(team, rsvpRecord.participantResponses);
      const html = generateRsvpConfirmationEmailHtml({
        team,
        rsvpRecord,
        isAcknowledgmentOnly: true,
        dashboardUrl: `${FRONTEND_URL}/student/dashboard?tab=rsvp&teamId=${encodeURIComponent(team.teamId)}`
      });
      await enqueueEmail(
        {
          category: 'rsvp_acknowledgment',
          to: [leaderEmail],
          subject: `CROSSROADS 2k27 Round ${roundNumber} RSVP Verification Acknowledged (${team.teamId})`,
          html,
          teamId: team.teamId,
          teamRef: team._id,
          event: team.event,
          roundNumber
        },
        { sendImmediately: true, isManual: true }
      );
    } catch (mailErr) {
      console.warn('[RSVP Acknowledgment Email Warning]', mailErr.message);
    }

    return res.json({
      success: true,
      msg: `Round ${roundNumber} RSVP verification acknowledged successfully.`,
      rsvp: rsvpRecord
    });
  } catch (err) {
    console.error('[Verify Student RSVP Error]', err);
    return res.status(500).json({ msg: 'Failed to acknowledge RSVP verification' });
  }
};

const getStudentRsvpHistory = async (req, res) => {
  try {
    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    const [verificationLogs, modificationLogs, deliveryLogs] = await Promise.all([
      RSVPVerificationLog.find({ registrationId: team._id }).sort({ acknowledgedAt: -1 }).lean(),
      TeamModificationLog.find({ registrationId: team._id })
        .sort({ modifiedAt: -1 })
        .select('participantId modificationType previousData updatedData modificationReason modifiedAt modifiedByRole')
        .lean(),
      RSVPDeliveryLog.find({ registrationId: team._id })
        .sort({ createdAt: -1 })
        .select('roundNumber deliveryStatus sentAt isRetry createdAt')
        .lean()
    ]);

    return res.json({
      teamId: team.teamId,
      verificationLogs,
      modificationLogs,
      deliveryLogs
    });
  } catch (err) {
    console.error('[Student RSVP History Error]', err);
    return res.status(500).json({ msg: 'Failed to load RSVP audit history' });
  }
};

// ============================================================================
// ADMIN RSVP MANAGEMENT & ANNOUNCEMENTS ENDPOINTS
// ============================================================================

const getAdminRsvpDashboard = async (req, res) => {
  try {
    const [settings, teams, deliveryLogs] = await Promise.all([
      SiteSetting.getSettings(),
      EventTeam.find({}).sort({ appliedAt: -1 }).lean(),
      RSVPDeliveryLog.find({}).select('deliveryStatus').lean()
    ]);

    const rows = await loadEnrichedRsvpRows({ teams, ensureBaseline: false });
    const stats = computeDashboardRsvpStats(rows, { allTeams: teams, deliveryLogs, settings });
    const deadlines = resolveRsvpDeadlines(settings);

    return res.json({
      ...stats,
      deadlines: {
        ...deadlines,
        rsvpConfig: settings.rsvpConfig
      },
      socialLinks: settings.socialLinks
    });
  } catch (err) {
    console.error('[Admin RSVP Dashboard Error]', err);
    return res.status(500).json({ msg: 'Failed to load RSVP dashboard statistics' });
  }
};

const getAdminRsvpRegistrations = async (req, res) => {
  try {
    const settings = await SiteSetting.getSettings();
    const baseQuery = buildRegistrationFilterQuery(req.query, { includeSearchRegex: true });
    const allTeams = await EventTeam.find(baseQuery).sort({ appliedAt: -1 }).lean();
    const rows = await loadEnrichedRsvpRows({ teams: allTeams, ensureBaseline: false });
    const filteredRows = filterJoinedRsvpRows(rows, req.query, settings);

    const sortBy = asString(req.query?.sortBy) || 'appliedAt';
    const sortDir = asString(req.query?.sortDir) === 'asc' ? 1 : -1;

    filteredRows.sort((a, b) => {
      if (sortBy === 'teamId') return a.team.teamId.localeCompare(b.team.teamId) * sortDir;
      if (sortBy === 'teamName') return a.team.teamName.localeCompare(b.team.teamName) * sortDir;
      if (sortBy === 'confirmedParticipantCount') {
        return ((a.rsvp?.confirmedParticipantCount || 0) - (b.rsvp?.confirmedParticipantCount || 0)) * sortDir;
      }
      if (sortBy === 'lastResponseAt') {
        const ta = new Date(a.rsvp?.lastResponseAt || 0).getTime();
        const tb = new Date(b.rsvp?.lastResponseAt || 0).getTime();
        return (ta - tb) * sortDir;
      }
      const da = new Date(a.team.appliedAt || 0).getTime();
      const db = new Date(b.team.appliedAt || 0).getTime();
      return (da - db) * sortDir;
    });

    const page = Math.max(parseInt(req.query?.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query?.limit, 10) || 25, 1), 200);
    const totalMatched = filteredRows.length;
    const totalPages = Math.max(1, Math.ceil(totalMatched / limit));
    const slice = filteredRows.slice((page - 1) * limit, page * limit);

    return res.json({
      totalMatched,
      page,
      limit,
      totalPages,
      matchedIds: filteredRows.map(({ team }) => team._id.toString()),
      registrations: slice.map((item) => formatAdminRsvpRow(item, settings))
    });
  } catch (err) {
    console.error('[Admin RSVP Registrations Error]', err);
    return res.status(500).json({ msg: 'Failed to load RSVP registrations' });
  }
};

const getAdminRsvpRegistrationById = async (req, res) => {
  try {
    if (!ensureObjectId(req.params.id, res)) return;
    const team = await EventTeam.findById(req.params.id);
    if (!team) return res.status(404).json({ msg: 'Registration not found' });

    await ensureTeamMembersHaveStableIds(team);
    const rsvpRecord = await ensureRsvpRecordForTeam(team, team.studentAccountId || null);
    const settings = await SiteSetting.getSettings();

    const [verificationLogs, modificationLogs, deliveryLogs] = await Promise.all([
      RSVPVerificationLog.find({ registrationId: team._id }).sort({ acknowledgedAt: -1 }).lean(),
      TeamModificationLog.find({ registrationId: team._id }).sort({ modifiedAt: -1 }).lean(),
      RSVPDeliveryLog.find({ registrationId: team._id }).sort({ createdAt: -1 }).lean()
    ]);

    return res.json({
      registration: team.toObject(),
      rsvp: {
        ...rsvpRecord.toObject(),
        displayStatus: computeStudentDisplayRsvpStatus({ rsvpRecord, settings })
      },
      verificationLogs,
      modificationLogs,
      deliveryLogs
    });
  } catch (err) {
    console.error('[Admin RSVP Registration Detail Error]', err);
    return res.status(500).json({ msg: 'Failed to retrieve RSVP details' });
  }
};

const resolveSelectedTargetTeams = async (req, settings) => {
  const {
    registrationIds = [],
    selectAllFiltered = false,
    filter = {}
  } = req.body || {};

  if (selectAllFiltered) {
    const baseQuery = buildRegistrationFilterQuery(filter, { includeSearchRegex: true });
    const teams = await EventTeam.find(baseQuery).sort({ appliedAt: 1 });
    const rows = await loadEnrichedRsvpRows({ teams, ensureBaseline: true });
    const filtered = filterJoinedRsvpRows(rows, filter, settings);
    return filtered;
  }

  const validIds = Array.isArray(registrationIds)
    ? registrationIds.filter((id) => mongoose.isValidObjectId(id))
    : [];
  if (validIds.length === 0) return [];

  const teams = await EventTeam.find({ _id: { $in: validIds } }).sort({ appliedAt: 1 });
  return loadEnrichedRsvpRows({ teams, ensureBaseline: true });
};

const previewAdminRsvpCampaign = async (req, res) => {
  try {
    const settings = await SiteSetting.getSettings();
    const deadlines = resolveRsvpDeadlines(settings);
    const roundNumber = Number(req.body?.roundNumber || 1);
    if (![1, 2, 3].includes(roundNumber)) {
      return res.status(400).json({ msg: 'RSVP roundNumber must be 1, 2, or 3.' });
    }

    const pairs = await resolveSelectedTargetTeams(req, settings);
    let alreadyCompletedCount = 0;
    let awaitingResponseCount = 0;
    let eligibleCount = 0;
    let excludedCount = 0;
    const selectedEventSet = new Set();
    const excludedReasonsSample = [];
    let previewHtml = '';

    for (const { team, rsvp } of pairs) {
      selectedEventSet.add(getEventDisplay(team.event));
      const check = evaluateTeamCampaignEligibility(team, rsvp, roundNumber);
      if (!check.eligible) {
        excludedCount += 1;
        if (excludedReasonsSample.length < 5) {
          excludedReasonsSample.push(`${team.teamId}: ${check.reason}`);
        }
      } else {
        eligibleCount += 1;
        if (rsvp?.initialSubmittedAt) alreadyCompletedCount += 1;
        else awaitingResponseCount += 1;

        if (!previewHtml) {
          const actionLinks = buildParticipantActionLinks(team, rsvp, roundNumber);
          previewHtml = generateRsvpCampaignEmailHtml({
            team,
            rsvpRecord: rsvp,
            roundNumber,
            deadlineIst: formatIstDisplay(req.body?.submissionDeadline || deadlines.submissionDeadline),
            participantActionLinks: actionLinks,
            dashboardUrl: `${FRONTEND_URL}/student/dashboard?tab=rsvp&teamId=${encodeURIComponent(team.teamId)}`
          });
        }
      }
    }

    return res.json({
      roundNumber,
      selectedEvents: Array.from(selectedEventSet),
      totalSelectedTeams: pairs.length,
      totalRecipients: eligibleCount,
      alreadyCompletedCount,
      awaitingResponseCount,
      excludedCount,
      excludedReasonsSample,
      estimatedEmailCount: eligibleCount,
      campaignDeadline: req.body?.submissionDeadline || deadlines.submissionDeadline,
      campaignWindowAllowed: deadlines.isCampaignWindowActive,
      previewHtml
    });
  } catch (err) {
    console.error('[Preview RSVP Campaign Error]', err);
    return res.status(500).json({ msg: 'Failed to preview RSVP campaign' });
  }
};

const dispatchOrScheduleRsvpCampaign = async (req, res, { mode = 'send', _nowOverride = null } = {}) => {
  try {
    const settings = await SiteSetting.getSettings();
    const now = _nowOverride instanceof Date ? _nowOverride : new Date();
    const deadlines = resolveRsvpDeadlines(settings, now);
    const roundNumber = Number(req.body?.roundNumber || 1);

    if (![1, 2, 3].includes(roundNumber)) {
      return res.status(400).json({ msg: 'Invalid RSVP roundNumber. Must be 1, 2, or 3.' });
    }

    const submissionDeadlineInput = req.body?.submissionDeadline || deadlines.submissionDeadline;
    const submissionDeadline = new Date(submissionDeadlineInput);
    if (!isWithinPermittedRsvpPeriod(submissionDeadline)) {
      return res.status(400).json({
        msg: 'Submission deadline must fall strictly within 25 January 2027 – 2 February 2027 (IST).'
      });
    }

    const scheduledAt = mode === 'schedule' ? new Date(req.body?.scheduledAt) : now;
    if (Number.isNaN(scheduledAt.getTime()) || !isWithinPermittedRsvpPeriod(scheduledAt)) {
      return res.status(403).json({
        code: 'OUTSIDE_RSVP_WINDOW',
        msg:
          mode === 'schedule'
            ? 'Scheduled campaign date must fall between 25 January 2027 and 2 February 2027 (IST).'
            : 'Immediate RSVP emails can only be sent between 25 January 2027 and 2 February 2027 (IST). Use "Schedule Campaign" to queue for the official window.'
      });
    }

    if (scheduledAt.getTime() > submissionDeadline.getTime()) {
      return res.status(400).json({ msg: 'Campaign send/schedule time must precede the submission deadline.' });
    }

    const pairs = await resolveSelectedTargetTeams(req, settings);
    if (pairs.length === 0) {
      return res.status(400).json({ msg: 'Select at least one registration to run this campaign.' });
    }

    const eligiblePairs = pairs.filter(({ team, rsvp }) => evaluateTeamCampaignEligibility(team, rsvp, roundNumber).eligible);
    if (eligiblePairs.length === 0) {
      return res.status(400).json({
        msg: `No selected teams satisfy the Round ${roundNumber} prerequisites (e.g., previous round must be initiated first and team must not be rejected).`
      });
    }

    const eventIds = [...new Set(eligiblePairs.map(({ team }) => team.event))];
    const regIds = eligiblePairs.map(({ team }) => team._id);

    const campaignKey = `R${roundNumber}-${crypto.createHash('sha1').update(`${roundNumber}:${scheduledAt.toISOString().slice(0, 13)}:${regIds.join(',')}`).digest('hex').slice(0, 12)}`;

    const duplicateRecent = await RSVPCampaign.findOne({
      campaignKey,
      campaignStatus: { $in: ['scheduled', 'processing', 'completed'] },
      createdAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) }
    });
    if (duplicateRecent) {
      return res.status(409).json({
        msg: 'An identical RSVP campaign for this exact round & selection was just created.'
      });
    }

    const campaign = await RSVPCampaign.create({
      roundNumber,
      eventIds,
      selectedRegistrationIds: regIds,
      filterSnapshot: req.body?.filter || null,
      scheduledAt,
      submissionDeadline,
      campaignStatus: mode === 'schedule' ? 'scheduled' : 'processing',
      campaignKey,
      createdBy: req.user?.email || req.user?.username || 'Admin',
      recipientCount: regIds.length,
      notes: asString(req.body?.notes).slice(0, 400)
    });

    if (mode === 'schedule') {
      return res.status(201).json({
        success: true,
        msg: `Round ${roundNumber} RSVP campaign scheduled for ${formatIstDisplay(scheduledAt)} (${regIds.length} teams).`,
        campaign
      });
    }

    const outcome = await processRsvpCampaign(campaign, { now });
    if (!outcome.ok) {
      return res.status(403).json({ msg: outcome.error, campaign });
    }

    return res.json({
      success: true,
      msg: `Round ${roundNumber} RSVP campaign executed! Sent: ${outcome.sentCount}, Queued: ${outcome.queuedCount}, Failed: ${outcome.failedCount}, Skipped: ${outcome.skippedCount}.`,
      ...outcome
    });
  } catch (err) {
    console.error('[RSVP Campaign Error]', err);
    return res.status(500).json({ msg: 'Failed to process RSVP campaign' });
  }
};

const sendAdminRsvpCampaign = (req, res) => dispatchOrScheduleRsvpCampaign(req, res, { mode: 'send' });
const scheduleAdminRsvpCampaign = (req, res) => dispatchOrScheduleRsvpCampaign(req, res, { mode: 'schedule' });

const getAdminRsvpCampaigns = async (_req, res) => {
  try {
    const campaigns = await RSVPCampaign.find({}).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ campaigns });
  } catch (err) {
    console.error('[Get RSVP Campaigns Error]', err);
    res.status(500).json({ msg: 'Failed to fetch RSVP campaigns' });
  }
};

const cancelAdminRsvpCampaign = async (req, res) => {
  try {
    if (!ensureObjectId(req.params.id, res)) return;
    const updated = await RSVPCampaign.findOneAndUpdate(
      { _id: req.params.id, campaignStatus: 'scheduled' },
      {
        $set: {
          campaignStatus: 'cancelled',
          cancelledAt: new Date(),
          cancelledBy: req.user?.email || 'Admin'
        }
      },
      { new: true }
    );
    if (!updated) {
      return res.status(400).json({ msg: 'Only pending scheduled campaigns can be cancelled.' });
    }
    return res.json({ success: true, msg: 'Scheduled campaign cancelled.', campaign: updated });
  } catch (err) {
    console.error('[Cancel RSVP Campaign Error]', err);
    return res.status(500).json({ msg: 'Failed to cancel campaign' });
  }
};

const retryAdminRsvpCampaign = async (req, res) => {
  try {
    if (!ensureObjectId(req.params.id, res)) return;
    const result = await retryFailedRsvpDeliveries(req.params.id);
    if (!result.ok) {
      return res.status(403).json({ msg: result.error });
    }
    return res.json({
      success: true,
      msg: `Retried ${result.retried} failed email(s): ${result.sentCount} sent, ${result.failedCount} failed.`,
      ...result
    });
  } catch (err) {
    console.error('[Retry RSVP Campaign Error]', err);
    return res.status(500).json({ msg: 'Failed to retry campaign emails' });
  }
};

const getAdminRsvpEmailLogs = async (req, res) => {
  try {
    const status = asString(req.query?.status) || 'all';
    const roundNumber = asString(req.query?.roundNumber) || 'all';
    const campaignId = asString(req.query?.campaignId) || '';
    const query = {};
    if (status !== 'all' && ['queued', 'sending', 'sent', 'failed'].includes(status)) {
      query.deliveryStatus = status;
    }
    if (roundNumber !== 'all' && ['1', '2', '3'].includes(roundNumber)) {
      query.roundNumber = Number(roundNumber);
    }
    if (campaignId && mongoose.isValidObjectId(campaignId)) {
      query.campaignId = campaignId;
    }

    const logs = await RSVPDeliveryLog.find(query).sort({ createdAt: -1 }).limit(150).lean();
    res.json({ logs });
  } catch (err) {
    console.error('[Admin RSVP Delivery Logs Error]', err);
    res.status(500).json({ msg: 'Failed to load RSVP email delivery logs' });
  }
};

const retrySingleAdminDeliveryLog = async (req, res) => {
  try {
    if (!ensureObjectId(req.params.id, res)) return;
    if (!isWithinPermittedRsvpPeriod(new Date())) {
      return res.status(403).json({
        msg: 'RSVP emails can only be dispatched between 25 January 2027 and 2 February 2027 (IST).'
      });
    }
    const log = await RSVPDeliveryLog.findById(req.params.id);
    if (!log) return res.status(404).json({ msg: 'Delivery log not found' });
    const team = await EventTeam.findById(log.registrationId);
    const rsvp = team ? await ensureRsvpRecordForTeam(team) : null;
    if (!team || !rsvp) return res.status(404).json({ msg: 'Team or RSVP record missing' });
    const campaign = await RSVPCampaign.findById(log.campaignId);

    const out = await sendSingleTeamRsvpEmail({
      campaignId: log.campaignId,
      team,
      rsvpRecord: rsvp,
      roundNumber: log.roundNumber,
      submissionDeadline: campaign?.submissionDeadline || new Date('2027-02-02T23:59:59+05:30'),
      isRetry: true,
      retryCount: (log.retryCount || 0) + 1
    });

    if (out.deliveryStatus === 'sent') {
      log.deliveryStatus = 'sent';
      log.sentAt = new Date();
      await log.save();
    }

    return res.json({
      success: out.deliveryStatus === 'sent',
      msg: `Individual RSVP retry status: ${out.deliveryStatus}`,
      deliveryStatus: out.deliveryStatus
    });
  } catch (err) {
    console.error('[Retry Single RSVP Log Error]', err);
    return res.status(500).json({ msg: 'Failed to retry RSVP delivery' });
  }
};

const adminCorrectRsvpRegistration = async (req, res) => {
  try {
    if (!ensureObjectId(req.params.id, res)) return;
    const team = await EventTeam.findById(req.params.id);
    if (!team) return res.status(404).json({ msg: 'Registration not found' });

    await ensureTeamMembersHaveStableIds(team);
    const rsvpRecord = await ensureRsvpRecordForTeam(team, team.studentAccountId || null);

    const {
      correctionReason = '',
      participantUpdates = [],
      eligibilityStatus = '',
      adminReviewResolutionNote = ''
    } = req.body || {};

    const cleanReason = asString(correctionReason);
    if (!cleanReason || cleanReason.length < 4) {
      return res.status(400).json({ msg: 'A clear administrative correction reason (min 4 characters) is required.' });
    }

    const previousState = {
      status: rsvpRecord.status,
      eligibilityStatus: rsvpRecord.eligibilityStatus,
      participantResponses: rsvpRecord.participantResponses,
      members: team.members
    };

    const now = new Date();
    let updatedResponses = (rsvpRecord.participantResponses || []).map((p) =>
      p.toObject ? p.toObject() : { ...p }
    );
    const teamMembersCopy = team.members.map((m) => ({
      memberId: m.memberId || m._id?.toString?.(),
      name: m.name,
      email: m.email,
      mobile: m.mobile,
      college: m.college || team.college || '',
      course: m.course || team.course || '',
      year: m.year || team.year || ''
    }));
    let teamMembersModified = false;

    if (Array.isArray(participantUpdates) && participantUpdates.length > 0) {
      for (const upd of participantUpdates) {
        const idx = updatedResponses.findIndex((p) => p.participantId === upd.participantId);
        if (idx === -1) continue;
        if (['pending', 'will_attend', 'will_not_attend'].includes(upd.attendanceStatus)) {
          updatedResponses[idx].attendanceStatus = upd.attendanceStatus;
          updatedResponses[idx].confirmedAt = now;
        }
        if (upd.memberDetails && updatedResponses[idx].participantRole === 'member') {
          const check = validateParticipantFields(upd.memberDetails, { label: 'Corrected Member' });
          if (!check.ok) {
            return res.status(400).json({ msg: check.message });
          }
          const c = check.cleaned;
          updatedResponses[idx].previousMemberSnapshot =
            updatedResponses[idx].previousMemberSnapshot || updatedResponses[idx].currentMemberSnapshot;
          updatedResponses[idx].currentMemberSnapshot = {
            ...updatedResponses[idx].currentMemberSnapshot,
            name: c.name,
            email: c.email,
            mobile: c.mobile,
            college: c.college,
            course: c.course,
            year: c.year
          };
          updatedResponses[idx].replacementStatus = 'replaced';

          const mIdx = teamMembersCopy.findIndex((m) => m.memberId === upd.participantId);
          if (mIdx !== -1) {
            teamMembersCopy[mIdx] = {
              ...teamMembersCopy[mIdx],
              name: c.name,
              email: c.email,
              mobile: c.mobile,
              college: c.college,
              course: c.course,
              year: c.year
            };
            teamMembersModified = true;
          }
        }
      }
    }

    const evalResult = evaluateTeamEligibility({
      eventId: team.event,
      participantResponses: updatedResponses,
      teamStatus: team.status
    });

    const resolvedEligibility = ['eligible', 'requires_admin_review', 'ineligible'].includes(eligibilityStatus)
      ? eligibilityStatus
      : evalResult.eligibilityStatus;

    rsvpRecord.participantResponses = updatedResponses;
    rsvpRecord.confirmedParticipantCount = evalResult.confirmedParticipantCount;
    rsvpRecord.notAttendingCount = evalResult.notAttendingCount;
    rsvpRecord.replacementCount = evalResult.replacementCount;
    rsvpRecord.eligibilityStatus = resolvedEligibility;
    rsvpRecord.adminReviewReasons =
      resolvedEligibility === 'eligible' ? [] : evalResult.adminReviewReasons;
    rsvpRecord.adminReviewedBy = req.user?.email || 'Admin';
    rsvpRecord.adminReviewedAt = now;
    rsvpRecord.adminReviewResolutionNote = asString(adminReviewResolutionNote).slice(0, 500);
    rsvpRecord.submittedAt = rsvpRecord.submittedAt || now;
    rsvpRecord.initialSubmittedAt = rsvpRecord.initialSubmittedAt || now;
    rsvpRecord.lastResponseAt = now;
    rsvpRecord.lockedAt = rsvpRecord.lockedAt || now;
    rsvpRecord.status = resolvedEligibility === 'eligible' ? 'verified' : 'verification_pending';
    rsvpRecord.version = (rsvpRecord.version || 1) + 1;
    await rsvpRecord.save();

    if (teamMembersModified) {
      team.members = teamMembersCopy;
      await team.save();
    }

    await supersedeActiveSnapshotsForEvent(
      team.event,
      `Admin correction applied to ${team.teamId} by ${req.user?.email || 'Admin'}`
    );

    await Promise.all([
      TeamModificationLog.create({
        registrationId: team._id,
        teamId: team.teamId,
        eventId: team.event,
        participantId: 'ADMIN_CORRECTION',
        modificationType: 'admin_correction',
        previousData: previousState,
        updatedData: {
          status: rsvpRecord.status,
          eligibilityStatus: rsvpRecord.eligibilityStatus,
          participantResponses: rsvpRecord.participantResponses
        },
        modifiedBy: req.user?.email || 'Admin',
        modifiedByRole: 'admin',
        modificationReason: cleanReason,
        modifiedAt: now
      }),
      RSVPVerificationLog.create({
        registrationId: team._id,
        teamId: team.teamId,
        eventId: team.event,
        roundNumber: Math.max(rsvpRecord.currentRound || 1, 1),
        verificationStatus: 'admin_corrected',
        acknowledgedAt: now,
        acknowledgedByEmail: req.user?.email || 'Admin',
        notes: cleanReason
      })
    ]);

    // Notify leader whenever an authorized admin modifies confirmed RSVP
    try {
      const { leaderEmail, ccList } = buildRsvpConfirmationRecipients(team, updatedResponses);
      const html = generateRsvpConfirmationEmailHtml({
        team,
        rsvpRecord,
        isCorrectionUpdate: true,
        correctionReason: cleanReason,
        dashboardUrl: `${FRONTEND_URL}/student/dashboard?tab=rsvp&teamId=${encodeURIComponent(team.teamId)}`
      });
      await enqueueEmail(
        {
          category: 'rsvp_admin_correction',
          to: [leaderEmail],
          cc: ccList,
          subject: `CROSSROADS 2k27 Administrative RSVP Update (${team.teamId})`,
          html,
          teamId: team.teamId,
          teamRef: team._id,
          event: team.event
        },
        { sendImmediately: true, isManual: true }
      );
    } catch (mailErr) {
      console.warn('[Admin RSVP Correction Email Warning]', mailErr.message);
    }

    return res.json({
      success: true,
      msg: `Administrative correction saved for ${team.teamId}. Active attendance snapshots invalidated and team leader notified.`,
      rsvp: rsvpRecord
    });
  } catch (err) {
    console.error('[Admin RSVP Correction Error]', err);
    return res.status(500).json({ msg: 'Failed to apply administrative RSVP correction' });
  }
};

const updateAdminRsvpSettings = async (req, res) => {
  try {
    const settings = await SiteSetting.getSettings({ bypassCache: true });
    const { rsvpConfig = {}, socialLinks = {} } = req.body || {};

    if (rsvpConfig && typeof rsvpConfig === 'object') {
      const nextCfg = {
        ...(settings.rsvpConfig?.toObject ? settings.rsvpConfig.toObject() : settings.rsvpConfig || {})
      };

      const checkDates = [
        ['campaignStartIst', rsvpConfig.campaignStartIst],
        ['campaignEndIst', rsvpConfig.campaignEndIst],
        ['submissionDeadlineIst', rsvpConfig.submissionDeadlineIst]
      ];
      for (const [label, val] of checkDates) {
        if (val !== undefined) {
          if (!isWithinPermittedRsvpPeriod(val)) {
            return res.status(400).json({
              msg: `${label} must stay within 25 January 2027 – 2 February 2027 (Asia/Kolkata IST).`
            });
          }
          nextCfg[label] = String(val).trim();
        }
      }

      if (new Date(nextCfg.campaignEndIst).getTime() < new Date(nextCfg.campaignStartIst).getTime()) {
        return res.status(400).json({ msg: 'Campaign End Date must not precede Campaign Start Date.' });
      }
      if (new Date(nextCfg.submissionDeadlineIst).getTime() > new Date('2027-02-02T23:59:59+05:30').getTime()) {
        return res.status(400).json({ msg: 'Submission deadline cannot exceed 2 February 2027, 11:59:59 PM IST.' });
      }

      if (typeof rsvpConfig.teamModificationDeadlineIst === 'string' && rsvpConfig.teamModificationDeadlineIst.trim()) {
        const d = new Date(rsvpConfig.teamModificationDeadlineIst);
        if (Number.isNaN(d.getTime())) {
          return res.status(400).json({ msg: 'Invalid team modification deadline format' });
        }
        nextCfg.teamModificationDeadlineIst = rsvpConfig.teamModificationDeadlineIst.trim();
      }
      if (typeof rsvpConfig.coordinatorAccessCutoffIst === 'string' && rsvpConfig.coordinatorAccessCutoffIst.trim()) {
        const d = new Date(rsvpConfig.coordinatorAccessCutoffIst);
        if (Number.isNaN(d.getTime())) {
          return res.status(400).json({ msg: 'Invalid coordinator access cutoff format' });
        }
        nextCfg.coordinatorAccessCutoffIst = rsvpConfig.coordinatorAccessCutoffIst.trim();
      }

      ['round1DateIst', 'round2DateIst', 'round3DateIst'].forEach((k) => {
        if (typeof rsvpConfig[k] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rsvpConfig[k].trim())) {
          nextCfg[k] = rsvpConfig[k].trim();
        }
      });

      settings.rsvpConfig = nextCfg;

      if (rsvpConfig.eventInfoOverrides && typeof rsvpConfig.eventInfoOverrides === 'object') {
        for (const [evKey, overrideVal] of Object.entries(rsvpConfig.eventInfoOverrides)) {
          if (Object.prototype.hasOwnProperty.call(EVENT_DISPLAY_NAMES, evKey) && overrideVal && typeof overrideVal === 'object') {
            settings.rsvpConfig.eventInfoOverrides.set(evKey, {
              venue: asString(overrideVal.venue).slice(0, 200),
              reportingTime: asString(overrideVal.reportingTime).slice(0, 120),
              startTime: asString(overrideVal.startTime).slice(0, 120),
              endTime: asString(overrideVal.endTime).slice(0, 120),
              rulesSummary: asString(overrideVal.rulesSummary).slice(0, 1000),
              reportingInstructions: asString(overrideVal.reportingInstructions).slice(0, 500),
              whatsappGroupUrl: asString(overrideVal.whatsappGroupUrl).slice(0, 260),
              coordinatorContactName: asString(overrideVal.coordinatorContactName).slice(0, 120),
              coordinatorContactPhone: asString(overrideVal.coordinatorContactPhone).slice(0, 30),
              coordinatorContactEmail: asString(overrideVal.coordinatorContactEmail).slice(0, 180),
              coordinatorContactApproved: Boolean(overrideVal.coordinatorContactApproved)
            });
          }
        }
      }
    }

    if (socialLinks && typeof socialLinks === 'object') {
      const currentLinks = settings.socialLinks?.toObject
        ? settings.socialLinks.toObject()
        : settings.socialLinks || {};
      ['websiteUrl', 'instagramUrl', 'linkedinUrl', 'whatsappGroupUrl', 'officialEmail', 'helplinePhone'].forEach(
        (key) => {
          if (typeof socialLinks[key] === 'string' && socialLinks[key].trim()) {
            currentLinks[key] = socialLinks[key].trim().slice(0, 260);
          }
        }
      );
      settings.socialLinks = currentLinks;
    }

    await settings.save();
    SiteSetting.invalidateCache();

    return res.json({
      success: true,
      msg: 'RSVP window, deadlines, and portal settings saved.',
      rsvpConfig: settings.rsvpConfig,
      socialLinks: settings.socialLinks
    });
  } catch (err) {
    console.error('[Update RSVP Settings Error]', err);
    return res.status(500).json({ msg: 'Failed to update RSVP settings' });
  }
};

const exportAdminRsvpExcel = async (req, res) => {
  try {
    const settings = await SiteSetting.getSettings();
    const baseQuery = buildRegistrationFilterQuery(req.query, { includeSearchRegex: true });
    const teams = await EventTeam.find(baseQuery).sort({ appliedAt: -1 }).lean();
    const rows = await loadEnrichedRsvpRows({ teams, ensureBaseline: false });
    const filteredRows = filterJoinedRsvpRows(rows, req.query, settings);

    const regIds = filteredRows.map(({ team }) => team._id);
    const [verificationLogs, modificationLogs] = await Promise.all([
      RSVPVerificationLog.find({ registrationId: { $in: regIds } }).sort({ acknowledgedAt: -1 }).lean(),
      TeamModificationLog.find({ registrationId: { $in: regIds } }).sort({ modifiedAt: -1 }).lean()
    ]);

    const scopeLabel = req.query?.event && req.query.event !== 'all' ? getEventDisplay(req.query.event) : 'All Events';
    const workbook = await buildRsvpExportWorkbook({
      scopeLabel,
      rows: filteredRows,
      verificationLogs,
      modificationLogs,
      includeSensitiveAudit: true
    });

    const filename = `CROSSROADS_2k27_Admin_RSVP_Export_${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    await workbook.xlsx.write(res);
    return res.end();
  } catch (err) {
    console.error('[Admin RSVP Export Error]', err);
    return res.status(500).json({ msg: 'Failed to export RSVP Excel workbook' });
  }
};

const generateEventAttendanceSnapshot = async (req, res) => {
  try {
    const eventId = asString(req.body?.eventId || req.body?.event);
    if (!eventId || !Object.prototype.hasOwnProperty.call(EVENT_DISPLAY_NAMES, eventId)) {
      return res.status(400).json({ msg: 'A valid single eventId is required to generate an attendance snapshot.' });
    }

    const dataset = await buildAttendanceDataset({
      eventId,
      datasetMode: 'rsvp_confirmed'
    });

    const prevLatest = await EventAttendanceSnapshot.findOne({ eventId })
      .sort({ snapshotVersion: -1 })
      .select('snapshotVersion')
      .lean();

    const nextVersion = (prevLatest?.snapshotVersion || 0) + 1;
    await supersedeActiveSnapshotsForEvent(eventId, `Replaced by Snapshot v${nextVersion}`);

    const snapshot = await EventAttendanceSnapshot.create({
      eventId,
      snapshotVersion: nextVersion,
      confirmedParticipantData: dataset.teams,
      confirmedTeamCount: dataset.teams.length,
      confirmedParticipantCount: dataset.totalConfirmedParticipants,
      flaggedTeamCount: dataset.flaggedTeamCount,
      generatedBy: req.user?.email || 'Admin',
      generatedAt: new Date(),
      snapshotStatus: 'active'
    });

    return res.status(201).json({
      success: true,
      msg: `Official Attendance Snapshot v${nextVersion} generated for ${getEventDisplay(eventId)} (${dataset.totalConfirmedParticipants} confirmed participants).`,
      snapshot
    });
  } catch (err) {
    console.error('[Generate Attendance Snapshot Error]', err);
    return res.status(500).json({ msg: 'Failed to generate attendance snapshot' });
  }
};

const listEventAttendanceSnapshots = async (req, res) => {
  try {
    const eventId = asString(req.query?.eventId);
    const query = eventId && eventId !== 'all' ? { eventId } : {};
    const snapshots = await EventAttendanceSnapshot.find(query)
      .sort({ generatedAt: -1 })
      .limit(50)
      .select('eventId snapshotVersion confirmedTeamCount confirmedParticipantCount flaggedTeamCount generatedBy generatedAt snapshotStatus supersededAt supersededReason')
      .lean();
    res.json({ snapshots });
  } catch (err) {
    console.error('[List Attendance Snapshots Error]', err);
    res.status(500).json({ msg: 'Failed to load attendance snapshots' });
  }
};

const resolveAdminAttendanceDataset = async (req) => {
  const eventId = asString(req.query?.eventId || req.query?.event);
  if (!eventId || !Object.prototype.hasOwnProperty.call(EVENT_DISPLAY_NAMES, eventId)) {
    return { error: 'Please select a valid specific event for attendance sheet export.' };
  }
  const datasetMode = req.query?.dataset === 'rsvp_confirmed' ? 'rsvp_confirmed' : 'complete';
  const baseQuery = buildRegistrationFilterQuery({ ...req.query, event: eventId }, { includeSearchRegex: true });
  const hasSubFilters = Boolean(
    (req.query?.collegeType && req.query.collegeType !== 'all') ||
      (req.query?.specificCollege && req.query.specificCollege !== 'all') ||
      (req.query?.search && String(req.query.search).trim()) ||
      (req.query?.status && req.query.status !== 'all')
  );

  const activeSnapshot =
    datasetMode === 'rsvp_confirmed' && !hasSubFilters
      ? await EventAttendanceSnapshot.findOne({ eventId, snapshotStatus: 'active' })
          .sort({ snapshotVersion: -1 })
          .lean()
      : null;

  const dataset = await buildAttendanceDataset({
    eventId,
    query: baseQuery,
    datasetMode,
    activeSnapshot
  });

  return { eventId, datasetMode, dataset };
};

const exportAdminAttendancePdf = async (req, res) => {
  try {
    const resolved = await resolveAdminAttendanceDataset(req);
    if (resolved.error) return res.status(400).json({ msg: resolved.error });
    const { eventId, datasetMode, dataset } = resolved;

    if (dataset.teams.length === 0) {
      return res.status(404).json({
        msg:
          datasetMode === 'rsvp_confirmed'
            ? 'No eligible RSVP-confirmed participants found for this event.'
            : 'No active registrations found for this event.'
      });
    }

    const pdfBuffer = await buildAttendanceSheetPdf({
      teams: dataset.teams,
      eventId,
      coordinatorName: 'Admin Control Room',
      filterSummary: datasetMode === 'rsvp_confirmed' ? 'RSVP Confirmed Only' : 'Complete Active Registrations',
      datasetMode,
      snapshotVersion: dataset.snapshotVersion,
      generatedAt: dataset.snapshotGeneratedAt || new Date()
    });

    const safeSlug = eventId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const tag = datasetMode === 'rsvp_confirmed' ? 'RSVP_Confirmed' : 'Complete_Registration';
    const filename = `CROSSROADS_2k27_${safeSlug}_${tag}_Attendance.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    console.error('[Admin Attendance PDF Error]', err);
    return res.status(500).json({ msg: 'Failed to generate attendance PDF' });
  }
};

const exportAdminAttendanceExcel = async (req, res) => {
  try {
    const resolved = await resolveAdminAttendanceDataset(req);
    if (resolved.error) return res.status(400).json({ msg: resolved.error });
    const { eventId, datasetMode, dataset } = resolved;

    if (dataset.teams.length === 0) {
      return res.status(404).json({
        msg:
          datasetMode === 'rsvp_confirmed'
            ? 'No eligible RSVP-confirmed participants found for this event.'
            : 'No active registrations found for this event.'
      });
    }

    const workbook = await buildAttendanceWorkbook({
      teams: dataset.teams,
      eventId,
      datasetMode,
      snapshotVersion: dataset.snapshotVersion,
      generatedAt: dataset.snapshotGeneratedAt || new Date()
    });

    const safeSlug = eventId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const tag = datasetMode === 'rsvp_confirmed' ? 'RSVP_Confirmed' : 'Complete_Registration';
    const filename = `CROSSROADS_2k27_${safeSlug}_${tag}_Attendance.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    await workbook.xlsx.write(res);
    return res.end();
  } catch (err) {
    console.error('[Admin Attendance Excel Error]', err);
    return res.status(500).json({ msg: 'Failed to export attendance Excel sheet' });
  }
};

// Admin Announcements CRUD
const getAdminAnnouncements = async (_req, res) => {
  try {
    const announcements = await Announcement.find({}).sort({ publishedAt: -1 }).limit(100).lean();
    res.json({ announcements });
  } catch (err) {
    console.error('[Get Admin Announcements Error]', err);
    res.status(500).json({ msg: 'Failed to fetch announcements' });
  }
};

const createAdminAnnouncement = async (req, res) => {
  try {
    const {
      title = '',
      message = '',
      priority = 'normal',
      targetType = 'global',
      eventIds = [],
      registrationIds = [],
      attachmentUrl = '',
      attachmentLabel = ''
    } = req.body || {};

    const cleanTitle = asString(title).slice(0, 200);
    const cleanMsg = asString(message).slice(0, 5000);
    if (!cleanTitle || !cleanMsg) {
      return res.status(400).json({ msg: 'Announcement title and message are required.' });
    }

    const validPriority = ['normal', 'important', 'urgent'].includes(priority) ? priority : 'normal';
    const validTarget = ['global', 'event', 'team'].includes(targetType) ? targetType : 'global';

    const cleanEvents = Array.isArray(eventIds)
      ? eventIds.filter((e) => Object.prototype.hasOwnProperty.call(EVENT_DISPLAY_NAMES, e))
      : [];
    const cleanRegs = Array.isArray(registrationIds)
      ? registrationIds.filter((id) => mongoose.isValidObjectId(id))
      : [];

    if (validTarget === 'event' && cleanEvents.length === 0) {
      return res.status(400).json({ msg: 'Select at least one target event for event-specific announcements.' });
    }
    if (validTarget === 'team' && cleanRegs.length === 0) {
      return res.status(400).json({ msg: 'Select at least one registration ID for team-specific announcements.' });
    }

    const safeUrl =
      attachmentUrl && /^https?:\/\/|^\//i.test(String(attachmentUrl).trim())
        ? String(attachmentUrl).trim().slice(0, 400)
        : '';

    const doc = await Announcement.create({
      title: cleanTitle,
      message: cleanMsg,
      priority: validPriority,
      targetType: validTarget,
      eventIds: validTarget === 'event' ? cleanEvents : [],
      registrationIds: validTarget === 'team' ? cleanRegs : [],
      attachmentUrl: safeUrl,
      attachmentLabel: asString(attachmentLabel).slice(0, 120),
      publishedBy: req.user?.email || 'Admin',
      publishedAt: new Date(),
      status: 'published'
    });

    return res.status(201).json({ success: true, msg: 'Announcement published to Student Dashboard.', announcement: doc });
  } catch (err) {
    console.error('[Create Announcement Error]', err);
    return res.status(500).json({ msg: 'Failed to publish announcement' });
  }
};

const deleteAdminAnnouncement = async (req, res) => {
  try {
    if (!ensureObjectId(req.params.id, res)) return;
    await Announcement.findByIdAndDelete(req.params.id);
    return res.json({ success: true, msg: 'Announcement deleted.' });
  } catch (err) {
    console.error('[Delete Announcement Error]', err);
    return res.status(500).json({ msg: 'Failed to delete announcement' });
  }
};

// ============================================================================
// COORDINATOR PORTAL RSVP ENDPOINTS (STRICTLY READ-ONLY & EVENT-SCOPED)
// ============================================================================

const checkCoordinatorCutoff = async (settings, res) => {
  const deadlines = resolveRsvpDeadlines(settings);
  if (deadlines.now.getTime() > deadlines.coordinatorAccessCutoff.getTime()) {
    res.status(403).json({
      code: 'COORDINATOR_CUTOFF_REACHED',
      msg: 'Coordinator RSVP access cutoff period has closed. Please contact the Admin.'
    });
    return false;
  }
  return true;
};

const getCoordinatorRsvpDashboard = async (req, res) => {
  try {
    const targetEventId = resolveAuthorizedEvent(req, res, req.query?.eventId ?? req.query?.event);
    if (!targetEventId) return;

    const settings = await SiteSetting.getSettings();
    const teams = await EventTeam.find({ event: targetEventId }).sort({ appliedAt: -1 }).lean();
    const rows = await loadEnrichedRsvpRows({ teams, ensureBaseline: false });
    const stats = computeDashboardRsvpStats(rows, { allTeams: teams, settings });
    const activeSnapshot = await EventAttendanceSnapshot.findOne({
      eventId: targetEventId,
      snapshotStatus: 'active'
    })
      .sort({ snapshotVersion: -1 })
      .select('snapshotVersion confirmedParticipantCount confirmedTeamCount flaggedTeamCount generatedAt')
      .lean();

    return res.json({
      eventId: targetEventId,
      eventName: getEventDisplay(targetEventId),
      stats: {
        totalRegisteredTeams: stats.overview.totalRegisteredTeams,
        totalRegisteredParticipants: stats.overview.totalRegisteredParticipants,
        rsvpCompletedTeams: stats.overview.teamsWithCompletedRsvp,
        rsvpPendingTeams: Math.max(
          0,
          stats.overview.totalRegisteredTeams - stats.overview.teamsWithCompletedRsvp
        ),
        confirmedAttendingParticipants: stats.overview.confirmedAttendingParticipants,
        participantsNotAttending: stats.overview.participantsNotAttending,
        replacedParticipants: stats.overview.replacedParticipants,
        rsvpCompletionPercentage: stats.overview.rsvpCompletionPercentage,
        teamsRequiringAdminReview: stats.overview.teamsRequiringAdminReview
      },
      activeSnapshot
    });
  } catch (err) {
    console.error('[Coordinator RSVP Dashboard Error]', err);
    return res.status(500).json({ msg: 'Failed to load event RSVP statistics' });
  }
};

const getCoordinatorRsvpRegistrations = async (req, res) => {
  try {
    const targetEventId = resolveAuthorizedEvent(req, res, req.query?.eventId ?? req.query?.event);
    if (!targetEventId) return;

    const settings = await SiteSetting.getSettings();
    const scopedQuery = buildCoordinatorScopedQuery(req.query, targetEventId);
    const teams = await EventTeam.find(scopedQuery).sort({ appliedAt: -1 }).lean();
    const rows = await loadEnrichedRsvpRows({ teams, ensureBaseline: false });
    const filteredRows = filterJoinedRsvpRows(rows, req.query, settings);

    const page = Math.max(parseInt(req.query?.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query?.limit, 10) || 50, 1), 200);
    const slice = filteredRows.slice((page - 1) * limit, page * limit);

    return res.json({
      eventId: targetEventId,
      eventName: getEventDisplay(targetEventId),
      totalMatched: filteredRows.length,
      page,
      limit,
      registrations: slice.map((item) => formatAdminRsvpRow(item, settings))
    });
  } catch (err) {
    console.error('[Coordinator RSVP Registrations Error]', err);
    return res.status(500).json({ msg: 'Failed to load event RSVP records' });
  }
};

const getCoordinatorRsvpRegistrationById = async (req, res) => {
  try {
    if (!ensureObjectId(req.params.id, res)) return;
    const targetEventId = resolveAuthorizedEvent(req, res, req.query?.eventId ?? req.query?.event);
    if (!targetEventId) return;

    const team = await EventTeam.findOne({ _id: req.params.id, event: targetEventId }).lean();
    if (!team) return res.status(404).json({ msg: 'Registration not found in your assigned event' });

    const rsvpRecord = await RSVPRecord.findOne({ registrationId: team._id }).lean();
    const settings = await SiteSetting.getSettings();

    return res.json({
      registration: team,
      rsvp: rsvpRecord
        ? {
            ...rsvpRecord,
            displayStatus: computeStudentDisplayRsvpStatus({ rsvpRecord, settings })
          }
        : null
    });
  } catch (err) {
    console.error('[Coordinator RSVP Detail Error]', err);
    return res.status(500).json({ msg: 'Failed to fetch team RSVP record' });
  }
};

const exportCoordinatorRsvpExcel = async (req, res) => {
  try {
    const targetEventId = resolveAuthorizedEvent(req, res, req.query?.eventId ?? req.query?.event);
    if (!targetEventId) return;

    const settings = await SiteSetting.getSettings();
    if (!(await checkCoordinatorCutoff(settings, res))) return;

    const scopedQuery = buildCoordinatorScopedQuery(req.query, targetEventId);
    const teams = await EventTeam.find(scopedQuery).sort({ appliedAt: -1 }).lean();
    const rows = await loadEnrichedRsvpRows({ teams, ensureBaseline: false });
    const filteredRows = filterJoinedRsvpRows(rows, req.query, settings);

    const regIds = filteredRows.map(({ team }) => team._id);
    const [verificationLogs, modificationLogs] = await Promise.all([
      RSVPVerificationLog.find({ registrationId: { $in: regIds } }).sort({ acknowledgedAt: -1 }).lean(),
      TeamModificationLog.find({ registrationId: { $in: regIds } })
        .sort({ modifiedAt: -1 })
        .select('teamId eventId participantId modificationType previousData updatedData modifiedAt')
        .lean()
    ]);

    const workbook = await buildRsvpExportWorkbook({
      scopeLabel: getEventDisplay(targetEventId),
      rows: filteredRows,
      verificationLogs,
      modificationLogs,
      includeSensitiveAudit: false // Restrict sensitive admin audit details per Section 19
    });

    const safeSlug = targetEventId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `CROSSROADS_2k27_${safeSlug}_RSVP_Data.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    await workbook.xlsx.write(res);
    return res.end();
  } catch (err) {
    console.error('[Coordinator RSVP Export Error]', err);
    return res.status(500).json({ msg: 'Failed to export event RSVP Excel' });
  }
};

const resolveCoordinatorAttendanceDataset = async (req, res) => {
  const targetEventId = resolveAuthorizedEvent(req, res, req.query?.eventId ?? req.query?.event);
  if (!targetEventId) return null;

  const settings = await SiteSetting.getSettings();
  if (!(await checkCoordinatorCutoff(settings, res))) return null;

  const datasetMode = req.query?.dataset === 'rsvp_confirmed' ? 'rsvp_confirmed' : 'complete';
  const scopedQuery = buildCoordinatorScopedQuery(req.query, targetEventId);
  const hasSubFilters = Boolean(
    (req.query?.collegeType && req.query.collegeType !== 'all') ||
      (req.query?.specificCollege && req.query.specificCollege !== 'all') ||
      (req.query?.search && String(req.query.search).trim()) ||
      (req.query?.regStatus && req.query.regStatus !== 'all')
  );

  const activeSnapshot =
    datasetMode === 'rsvp_confirmed' && !hasSubFilters
      ? await EventAttendanceSnapshot.findOne({ eventId: targetEventId, snapshotStatus: 'active' })
          .sort({ snapshotVersion: -1 })
          .lean()
      : null;

  const dataset = await buildAttendanceDataset({
    eventId: targetEventId,
    query: scopedQuery,
    datasetMode,
    activeSnapshot
  });

  return { targetEventId, datasetMode, dataset };
};

const exportCoordinatorRsvpAttendancePdf = async (req, res) => {
  try {
    const resolved = await resolveCoordinatorAttendanceDataset(req, res);
    if (!resolved) return;
    const { targetEventId, datasetMode, dataset } = resolved;

    if (dataset.teams.length === 0) {
      return res.status(404).json({
        msg:
          datasetMode === 'rsvp_confirmed'
            ? 'No RSVP-confirmed eligible participants available for this event yet.'
            : 'No registrations match the current filters for attendance sheet.'
      });
    }

    const pdfBuffer = await buildAttendanceSheetPdf({
      teams: dataset.teams,
      eventId: targetEventId,
      coordinatorName: req.coordinator?.name || '',
      filterSummary: datasetMode === 'rsvp_confirmed' ? 'RSVP Confirmed Only' : 'Complete Registrations',
      datasetMode,
      snapshotVersion: dataset.snapshotVersion,
      generatedAt: dataset.snapshotGeneratedAt || new Date()
    });

    const safeSlug = targetEventId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const tag = datasetMode === 'rsvp_confirmed' ? 'RSVP_Confirmed' : 'Complete_Registration';
    const filename = `CROSSROADS_2k27_${safeSlug}_${tag}_Attendance_Sheet.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    console.error('[Coordinator Attendance PDF Error]', err);
    return res.status(500).json({ msg: 'Failed to generate attendance sheet PDF' });
  }
};

const exportCoordinatorRsvpAttendanceExcel = async (req, res) => {
  try {
    const resolved = await resolveCoordinatorAttendanceDataset(req, res);
    if (!resolved) return;
    const { targetEventId, datasetMode, dataset } = resolved;

    if (dataset.teams.length === 0) {
      return res.status(404).json({
        msg:
          datasetMode === 'rsvp_confirmed'
            ? 'No RSVP-confirmed eligible participants available for this event yet.'
            : 'No registrations match the current filters for Excel attendance sheet.'
      });
    }

    const workbook = await buildAttendanceWorkbook({
      teams: dataset.teams,
      eventId: targetEventId,
      datasetMode,
      snapshotVersion: dataset.snapshotVersion,
      generatedAt: dataset.snapshotGeneratedAt || new Date()
    });

    const safeSlug = targetEventId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const tag = datasetMode === 'rsvp_confirmed' ? 'RSVP_Confirmed' : 'Complete_Registration';
    const filename = `CROSSROADS_2k27_${safeSlug}_${tag}_Attendance_Sheet.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    await workbook.xlsx.write(res);
    return res.end();
  } catch (err) {
    console.error('[Coordinator Attendance Excel Error]', err);
    return res.status(500).json({ msg: 'Failed to generate Excel attendance sheet' });
  }
};

module.exports = {
  // Student RSVP
  getStudentRsvpDetails,
  submitStudentRsvp,
  verifyStudentRsvp,
  getStudentRsvpHistory,
  // Admin RSVP & Announcements
  getAdminRsvpDashboard,
  getAdminRsvpRegistrations,
  getAdminRsvpRegistrationById,
  previewAdminRsvpCampaign,
  sendAdminRsvpCampaign,
  scheduleAdminRsvpCampaign,
  getAdminRsvpCampaigns,
  cancelAdminRsvpCampaign,
  retryAdminRsvpCampaign,
  getAdminRsvpEmailLogs,
  retrySingleAdminDeliveryLog,
  adminCorrectRsvpRegistration,
  updateAdminRsvpSettings,
  exportAdminRsvpExcel,
  exportAdminAttendancePdf,
  exportAdminAttendanceExcel,
  generateEventAttendanceSnapshot,
  listEventAttendanceSnapshots,
  getAdminAnnouncements,
  createAdminAnnouncement,
  deleteAdminAnnouncement,
  // Coordinator RSVP (Read-Only)
  getCoordinatorRsvpDashboard,
  getCoordinatorRsvpRegistrations,
  getCoordinatorRsvpRegistrationById,
  exportCoordinatorRsvpExcel,
  exportCoordinatorRsvpAttendancePdf,
  exportCoordinatorRsvpAttendanceExcel,
  // Testable pure helpers
  dispatchOrScheduleRsvpCampaign
};
