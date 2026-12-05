const EventTeam = require('../models/EventTeam');
const RSVPRecord = require('../models/RSVPRecord');
const RSVPCampaign = require('../models/RSVPCampaign');
const RSVPDeliveryLog = require('../models/RSVPDeliveryLog');
const SiteSetting = require('../models/SiteSetting');
const {
  FRONTEND_URL,
  getEventDisplay,
  formatIstDisplay,
  generateRsvpCampaignEmailHtml
} = require('./mailer');
const { enqueueEmail, processSingleEmailLog, triggerBackgroundQueueDrain } = require('./emailWorker');
const { ensureTeamMembersHaveStableIds, ensureRsvpRecordForTeam } = require('./studentProvisioning');
const {
  isWithinPermittedRsvpPeriod,
  resolveRsvpDeadlines,
  signRsvpActionToken
} = require('./rsvpDomain');

let rsvpInterval = null;
let rsvpTickRunning = false;

/**
 * Evaluate whether a team satisfies prerequisite round progression rules (Section 16.5):
 * Round 2 cannot precede Round 1; Round 3 cannot precede Round 2; Rejected registrations are excluded.
 */
const evaluateTeamCampaignEligibility = (team, rsvpRecord, roundNumber) => {
  if (!team || !team.leader?.email) {
    return { eligible: false, reason: 'Missing leader email' };
  }
  if (team.status === 'rejected') {
    return { eligible: false, reason: 'Registration rejected' };
  }
  if (roundNumber === 2) {
    if (!rsvpRecord?.round1InitiatedAt && (rsvpRecord?.currentRound || 0) < 1) {
      return { eligible: false, reason: 'Round 1 not yet initiated for team' };
    }
  }
  if (roundNumber === 3) {
    if (!rsvpRecord?.round2InitiatedAt && (rsvpRecord?.currentRound || 0) < 2) {
      return { eligible: false, reason: 'Round 2 not yet initiated for team' };
    }
  }
  return { eligible: true, reason: '' };
};

/**
 * Generate per-participant signed action links (Will Attend / Will Not Attend / Replace)
 * targeting the authenticated Student Dashboard RSVP workflow without mutating data on GET.
 */
const buildParticipantActionLinks = (team, rsvpRecord, roundNumber) => {
  const map = {};
  const responses = Array.isArray(rsvpRecord?.participantResponses) ? rsvpRecord.participantResponses : [];
  for (const p of responses) {
    const isLeaderOrSolo = p.participantRole === 'leader' || p.participantRole === 'solo';
    const makeUrl = (action) => {
      const token = signRsvpActionToken({
        registrationId: team._id,
        teamId: team.teamId,
        leaderEmail: team.leader.email,
        participantId: p.participantId,
        action,
        roundNumber
      });
      return `${FRONTEND_URL}/student/dashboard?tab=rsvp&teamId=${encodeURIComponent(
        team.teamId
      )}&rsvpToken=${encodeURIComponent(token)}`;
    };
    map[p.participantId] = {
      willAttendUrl: makeUrl('will_attend'),
      willNotAttendUrl: makeUrl('will_not_attend'),
      ...(isLeaderOrSolo ? {} : { replaceUrl: makeUrl('replace') })
    };
  }
  return map;
};

/**
 * Dispatch one RSVP email for a single registration & record DeliveryLog + RSVPRecord round state.
 * Retries pass `{ isRetry: true }` and MUST NOT increment RSVP round or reset responses.
 */
const sendSingleTeamRsvpEmail = async ({
  campaignId,
  team,
  rsvpRecord,
  roundNumber,
  submissionDeadline,
  isRetry = false,
  retryCount = 0
}) => {
  const leaderEmail = team.leader.email.trim().toLowerCase();
  const dashboardUrl = `${FRONTEND_URL}/student/dashboard?tab=rsvp&teamId=${encodeURIComponent(team.teamId)}`;
  const participantActionLinks = buildParticipantActionLinks(team, rsvpRecord, roundNumber);
  const deadlineIst = formatIstDisplay(submissionDeadline);
  const html = generateRsvpCampaignEmailHtml({
    team,
    rsvpRecord,
    roundNumber,
    deadlineIst,
    participantActionLinks,
    dashboardUrl
  });

  const roundTitle =
    roundNumber === 1
      ? 'Round 1: Confirm Attendance'
      : roundNumber === 2
        ? rsvpRecord?.initialSubmittedAt
          ? 'Round 2: Verify Confirmed Attendance'
          : 'Round 2 Reminder: Confirm Attendance'
        : rsvpRecord?.initialSubmittedAt
          ? 'Round 3: Final Verification Notice'
          : 'Round 3 Final Deadline: Confirm Attendance';

  const deliveryDoc = await RSVPDeliveryLog.create({
    campaignId,
    registrationId: team._id,
    teamId: team.teamId,
    eventId: team.event,
    recipient: leaderEmail,
    roundNumber,
    deliveryStatus: 'queued',
    retryCount,
    isRetry
  });

  let finalDeliveryStatus = 'queued';
  let failureReason = '';
  let sentVia = '';
  let providerMessageId = '';
  let emailLogId = null;

  try {
    const mailResult = await enqueueEmail(
      {
        category: `rsvp_campaign_round_${roundNumber}`,
        to: [leaderEmail],
        subject: `CROSSROADS 2k27 [${roundTitle}] – ${getEventDisplay(team.event)} (${team.teamId})`,
        html,
        teamId: team.teamId,
        teamRef: team._id,
        event: team.event,
        campaignId,
        roundNumber
      },
      { sendImmediately: true, isManual: true }
    );

    emailLogId = mailResult?.log?._id || null;
    if (mailResult?.success && mailResult?.log?.status === 'sent') {
      finalDeliveryStatus = 'sent';
      sentVia = mailResult.sentVia || mailResult.log.sentVia || '';
      providerMessageId = mailResult.log.messageId || '';
    } else if (mailResult?.log?.status === 'queued') {
      finalDeliveryStatus = 'queued';
      failureReason = mailResult.error || mailResult.log.lastError || '';
    } else {
      finalDeliveryStatus = 'failed';
      failureReason = mailResult?.error || mailResult?.log?.lastError || 'SMTP dispatch failed';
    }
  } catch (err) {
    finalDeliveryStatus = 'failed';
    failureReason = String(err.message || 'Dispatch failed').slice(0, 500);
  }

  deliveryDoc.deliveryStatus = finalDeliveryStatus;
  deliveryDoc.sentVia = sentVia;
  deliveryDoc.providerMessageId = providerMessageId;
  deliveryDoc.emailLogId = emailLogId;
  deliveryDoc.failureReason = failureReason;
  if (finalDeliveryStatus === 'sent') {
    deliveryDoc.sentAt = new Date();
  }
  await deliveryDoc.save();

  const now = new Date();
  const roundFieldPrefix = `round${roundNumber}`;
  const roundDateField = `${roundFieldPrefix}InitiatedAt`;
  const roundStatusField = `${roundFieldPrefix}EmailStatus`;

  const updateSet = {
    [roundStatusField]: finalDeliveryStatus,
    lastEmailStatus: finalDeliveryStatus,
    lastEmailSentAt: finalDeliveryStatus === 'sent' ? now : rsvpRecord.lastEmailSentAt
  };

  if (!isRetry) {
    updateSet.currentRound = Math.max(rsvpRecord.currentRound || 0, roundNumber);
    if (!rsvpRecord[roundDateField]) {
      updateSet[roundDateField] = now;
    }
    if (!rsvpRecord.initialSubmittedAt && rsvpRecord.status === 'not_initiated') {
      updateSet.status = 'awaiting_response';
    } else if (rsvpRecord.initialSubmittedAt && roundNumber >= 2 && rsvpRecord.status === 'submitted') {
      updateSet.status = 'verification_pending';
    }
  }

  await RSVPRecord.updateOne({ _id: rsvpRecord._id }, { $set: updateSet });

  return { deliveryStatus: finalDeliveryStatus, deliveryDoc };
};

/**
 * Process an active or due RSVPCampaign document with batch concurrency (batchSize = 5)
 * enforcing the 25 Jan – 2 Feb 2027 IST campaign window.
 */
const processRsvpCampaign = async (campaignDoc, { now = new Date() } = {}) => {
  if (!isWithinPermittedRsvpPeriod(now)) {
    campaignDoc.campaignStatus = 'failed';
    campaignDoc.notes = `${campaignDoc.notes ? `${campaignDoc.notes} | ` : ''}Rejected execution outside permitted 25 Jan – 02 Feb 2027 IST window.`;
    await campaignDoc.save();
    return {
      ok: false,
      error: 'RSVP campaign emails can only be sent between 25 January 2027 and 2 February 2027 (IST).'
    };
  }

  const teams = await EventTeam.find({ _id: { $in: campaignDoc.selectedRegistrationIds || [] } }).sort({
    appliedAt: 1
  });

  let sentCount = 0;
  let queuedCount = 0;
  let failedCount = 0;
  let skippedCount = 0;

  const eligiblePairs = [];
  for (const team of teams) {
    await ensureTeamMembersHaveStableIds(team);
    const rsvpRecord = await ensureRsvpRecordForTeam(team, team.studentAccountId || null);
    const eligibility = evaluateTeamCampaignEligibility(team, rsvpRecord, campaignDoc.roundNumber);
    if (!eligibility.eligible) {
      skippedCount += 1;
    } else {
      eligiblePairs.push({ team, rsvpRecord });
    }
  }

  const BATCH_SIZE = 5;
  for (let i = 0; i < eligiblePairs.length; i += BATCH_SIZE) {
    const chunk = eligiblePairs.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      chunk.map(({ team, rsvpRecord }) =>
        sendSingleTeamRsvpEmail({
          campaignId: campaignDoc._id,
          team,
          rsvpRecord,
          roundNumber: campaignDoc.roundNumber,
          submissionDeadline: campaignDoc.submissionDeadline,
          isRetry: false
        })
      )
    );
    results.forEach((r) => {
      if (r.deliveryStatus === 'sent') sentCount += 1;
      else if (r.deliveryStatus === 'queued') queuedCount += 1;
      else failedCount += 1;
    });
  }

  triggerBackgroundQueueDrain();

  campaignDoc.recipientCount = eligiblePairs.length;
  campaignDoc.sentCount = sentCount;
  campaignDoc.queuedCount = queuedCount;
  campaignDoc.failedCount = failedCount;
  campaignDoc.skippedCount = skippedCount;
  campaignDoc.completedAt = new Date();
  campaignDoc.campaignStatus = failedCount > 0 ? 'partial_failed' : 'completed';
  await campaignDoc.save();

  return {
    ok: true,
    campaign: campaignDoc,
    sentCount,
    queuedCount,
    failedCount,
    skippedCount
  };
};

/**
 * Retry ONLY failed deliveries in an existing campaign without creating a new RSVP round.
 */
const retryFailedRsvpDeliveries = async (campaignId, { now = new Date() } = {}) => {
  if (!isWithinPermittedRsvpPeriod(now)) {
    return {
      ok: false,
      error: 'RSVP retry emails can only be sent between 25 January 2027 and 2 February 2027 (IST).'
    };
  }

  const campaign = await RSVPCampaign.findById(campaignId);
  if (!campaign) return { ok: false, error: 'Campaign not found' };
  if (campaign.campaignStatus === 'cancelled') {
    return { ok: false, error: 'Cannot retry a cancelled campaign' };
  }

  const failedLogs = await RSVPDeliveryLog.find({
    campaignId: campaign._id,
    deliveryStatus: 'failed'
  });

  if (failedLogs.length === 0) {
    return { ok: true, retried: 0, sentCount: 0, failedCount: 0 };
  }

  let sentCount = 0;
  let failedCount = 0;

  for (const logEntry of failedLogs) {
    const team = await EventTeam.findById(logEntry.registrationId);
    const rsvpRecord = team ? await RSVPRecord.findOne({ registrationId: team._id }) : null;
    if (!team || !rsvpRecord || team.status === 'rejected') continue;

    // Avoid retrying if a later delivery already succeeded for the same campaign + registration
    const alreadySentLater = await RSVPDeliveryLog.exists({
      campaignId: campaign._id,
      registrationId: team._id,
      deliveryStatus: 'sent'
    });
    if (alreadySentLater) continue;

    if (logEntry.emailLogId) {
      await processSingleEmailLog(logEntry.emailLogId).catch(() => {});
    }

    const res = await sendSingleTeamRsvpEmail({
      campaignId: campaign._id,
      team,
      rsvpRecord,
      roundNumber: campaign.roundNumber,
      submissionDeadline: campaign.submissionDeadline,
      isRetry: true,
      retryCount: (logEntry.retryCount || 0) + 1
    });

    if (res.deliveryStatus === 'sent') {
      sentCount += 1;
      logEntry.deliveryStatus = 'sent';
      logEntry.sentAt = new Date();
      await logEntry.save();
    } else {
      failedCount += 1;
    }
  }

  if (sentCount > 0) {
    campaign.sentCount = (campaign.sentCount || 0) + sentCount;
    campaign.failedCount = Math.max(0, (campaign.failedCount || 0) - sentCount);
    if (campaign.failedCount === 0) {
      campaign.campaignStatus = 'completed';
    }
    await campaign.save();
  }

  return { ok: true, retried: failedLogs.length, sentCount, failedCount };
};

/**
 * Scheduled worker called by `/api/cron/rsvp-campaigns` and background Node interval.
 * Atomically claims due `scheduled` campaigns whose scheduledAt <= now within Jan 25 – Feb 2 IST.
 */
const checkAndRunDueRsvpCampaigns = async ({ now = new Date() } = {}) => {
  if (!isWithinPermittedRsvpPeriod(now)) {
    return { executed: 0, reason: 'Outside 25 Jan – 02 Feb 2027 IST campaign window' };
  }

  const settings = await SiteSetting.getSettings();
  const deadlines = resolveRsvpDeadlines(settings, now);
  if (now.getTime() > deadlines.campaignEnd.getTime()) {
    return { executed: 0, reason: 'Configured RSVP campaign period has ended' };
  }

  let executed = 0;
  const results = [];

  while (true) {
    const due = await RSVPCampaign.findOneAndUpdate(
      {
        campaignStatus: 'scheduled',
        scheduledAt: { $lte: now }
      },
      { $set: { campaignStatus: 'processing' } },
      { new: true, sort: { scheduledAt: 1 } }
    );

    if (!due) break;
    const outcome = await processRsvpCampaign(due, { now });
    executed += 1;
    results.push({ campaignId: due._id.toString(), roundNumber: due.roundNumber, ...outcome });
  }

  return { executed, results };
};

const startRsvpCampaignScheduler = () => {
  if (process.env.VERCEL || rsvpInterval) return;
  rsvpInterval = setInterval(async () => {
    if (rsvpTickRunning) return;
    rsvpTickRunning = true;
    try {
      await checkAndRunDueRsvpCampaigns();
    } catch (err) {
      console.warn('[RSVP Scheduler Tick Warning]', err.message);
    } finally {
      rsvpTickRunning = false;
    }
  }, 60 * 1000);
  if (typeof rsvpInterval.unref === 'function') {
    rsvpInterval.unref();
  }
};

const stopRsvpCampaignScheduler = () => {
  if (rsvpInterval) {
    clearInterval(rsvpInterval);
    rsvpInterval = null;
  }
};

module.exports = {
  evaluateTeamCampaignEligibility,
  buildParticipantActionLinks,
  sendSingleTeamRsvpEmail,
  processRsvpCampaign,
  retryFailedRsvpDeliveries,
  checkAndRunDueRsvpCampaigns,
  startRsvpCampaignScheduler,
  stopRsvpCampaignScheduler
};
