require('dotenv').config();
const mongoose = require('mongoose');
const EventTeam = require('../models/EventTeam');
const StudentAccount = require('../models/StudentAccount');
const EmailLog = require('../models/EmailLog');
const {
  BRAND_NAME,
  FRONTEND_URL,
  generateProfilePhotoReminderEmailHtml,
  sendMailRoundRobin
} = require('./mailer');
const {
  ensureStudentAccountForTeam,
  ensureRsvpRecordForTeam
} = require('./studentProvisioning');
const { enqueueBatchEmails } = require('./emailWorker');
const { buildRegistrationFilterQuery } = require('./queryBuilder');

const escapeRegex = (value) =>
  String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Inspect whether a team is missing the leader photo or any member photo.
 */
const inspectTeamPhotoStatus = (team) => {
  const members = Array.isArray(team?.members) ? team.members : [];
  const hasLeaderPhoto = Boolean(team?.leader?.photoUrl && String(team.leader.photoUrl).trim());
  const uploadedMemberCount = members.filter(
    (m) => m?.photoUrl && String(m.photoUrl).trim()
  ).length;
  const totalMembersCount = members.length;
  const missingMemberCount = Math.max(0, totalMembersCount - uploadedMemberCount);

  return {
    hasLeaderPhoto,
    uploadedMemberCount,
    totalMembersCount,
    missingMemberCount,
    hasMissing: !hasLeaderPhoto || missingMemberCount > 0
  };
};

/**
 * Dispatch Student Dashboard profile-photo upload reminder emails to existing team leaders.
 * Reused by both Admin API (queued batch) and standalone CLI dispatch script.
 */
const sendPhotoUploadReminderEmails = async ({
  teamIds = [],
  teamId = '',
  teamName = '',
  filter = {},
  onlyMissingPhotos = true,
  force = false,
  dryRun = false,
  useQueue = false
} = {}) => {
  let query = {};
  if (Array.isArray(teamIds) && teamIds.length > 0) {
    query = { _id: { $in: teamIds } };
  } else if (teamId) {
    query = { teamId: String(teamId).trim() };
  } else if (teamName) {
    query = { teamName: new RegExp(escapeRegex(teamName), 'i') };
  } else {
    query = buildRegistrationFilterQuery(filter);
  }

  const teams = await EventTeam.find(query).sort({ createdAt: 1 });
  if (teams.length === 0) {
    return {
      totalMatched: 0,
      eligibleCount: 0,
      sentCount: 0,
      failedCount: 0,
      remainingQueued: 0,
      skippedCount: 0,
      usedAccounts: [],
      dryRun: Boolean(dryRun),
      results: []
    };
  }

  const loginUrl = `${FRONTEND_URL}/student/login`;
  const results = [];
  const queuedPayloads = [];
  let sentCount = 0;
  let failedCount = 0;
  let remainingQueued = 0;
  let skippedCount = 0;
  const usedAccounts = new Set();

  for (const team of teams) {
    const leaderEmail = String(team.leader?.email || '').trim().toLowerCase();
    if (!leaderEmail) {
      skippedCount += 1;
      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        status: 'skipped',
        reason: 'Missing leader email'
      });
      continue;
    }

    const photoStatus = inspectTeamPhotoStatus(team);
    if (onlyMissingPhotos && !photoStatus.hasMissing) {
      skippedCount += 1;
      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        ...photoStatus,
        status: 'skipped',
        reason: 'Leader and all member photos already uploaded'
      });
      continue;
    }

    if (!force) {
      const existingLog = await EmailLog.findOne({
        category: 'profile_photo_reminder',
        status: { $in: ['sent', 'queued', 'sending'] },
        teamRef: team._id
      }).lean();

      if (existingLog) {
        skippedCount += 1;
        results.push({
          teamId: team.teamId,
          teamName: team.teamName,
          leaderEmail,
          status: 'skipped',
          reason: `Already ${existingLog.status} at ${(existingLog.sentAt || existingLog.createdAt)?.toISOString?.() || ''}`
        });
        continue;
      }
    }

    // Ensure StudentAccount & RSVPRecord exist idempotently (never resets changed passwords)
    const { account } = await ensureStudentAccountForTeam(team);
    await ensureRsvpRecordForTeam(team, account?._id);

    const tempPassword = account?.mustChangePassword ? StudentAccount.DEFAULT_TEMP_PASSWORD : '';
    const html = generateProfilePhotoReminderEmailHtml({
      team,
      studentAccount: account,
      tempPassword,
      loginUrl
    });
    const subject = `${BRAND_NAME} Action Required: Upload Team Leader & Member Photos (${team.teamId})`;

    if (dryRun) {
      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        loginUrl,
        ...photoStatus,
        includesDefaultTempPassword: Boolean(tempPassword),
        status: 'dry_run_ready'
      });
      continue;
    }

    const emailPayload = {
      category: 'profile_photo_reminder',
      to: [leaderEmail],
      cc: [],
      subject,
      html,
      teamId: team.teamId,
      teamRef: team._id,
      event: team.event
    };

    if (useQueue) {
      queuedPayloads.push(emailPayload);
      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        ...photoStatus,
        status: 'queued_for_dispatch'
      });
      continue;
    }

    const log = await EmailLog.create({
      ...emailPayload,
      status: 'sending',
      attempts: 1
    });

    try {
      const dispatch = await sendMailRoundRobin({
        to: leaderEmail,
        subject,
        html
      });

      log.status = 'sent';
      log.sentVia = dispatch.sentVia || '';
      log.messageId = dispatch.info?.messageId || '';
      log.sentAt = new Date();
      await log.save();

      sentCount += 1;
      if (dispatch.sentVia) usedAccounts.add(dispatch.sentVia);

      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        loginUrl,
        ...photoStatus,
        status: 'sent',
        sentVia: dispatch.sentVia,
        messageId: dispatch.info?.messageId || ''
      });
    } catch (err) {
      log.status = 'failed';
      log.lastError = err.message || 'SMTP dispatch failed';
      await log.save();

      failedCount += 1;
      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        ...photoStatus,
        status: 'failed',
        error: err.message
      });
    }
  }

  if (!dryRun && useQueue && queuedPayloads.length > 0) {
    const batchResult = await enqueueBatchEmails(queuedPayloads);
    sentCount = batchResult.sent;
    failedCount = batchResult.failed;
    remainingQueued = batchResult.remainingQueued;
    (batchResult.usedAccounts || []).forEach((u) => usedAccounts.add(u));
  }

  return {
    totalMatched: teams.length,
    eligibleCount: dryRun
      ? results.filter((r) => r.status === 'dry_run_ready').length
      : teams.length - skippedCount,
    sentCount,
    failedCount,
    remainingQueued,
    skippedCount,
    usedAccounts: Array.from(usedAccounts),
    dryRun: Boolean(dryRun),
    results
  };
};

function parseCliArgs(argv) {
  const args = {
    teamId: '',
    teamName: '',
    all: false,
    onlyMissingPhotos: true,
    force: false,
    dryRun: false
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--team-id' && argv[i + 1]) {
      args.teamId = String(argv[++i]).trim();
    } else if (token === '--team-name' && argv[i + 1]) {
      args.teamName = String(argv[++i]).trim();
    } else if (token === '--all') {
      args.all = true;
    } else if (token === '--include-completed') {
      args.onlyMissingPhotos = false;
    } else if (token === '--force') {
      args.force = true;
    } else if (token === '--dry-run') {
      args.dryRun = true;
    }
  }

  return args;
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  if (!args.teamId && !args.teamName && !args.all) {
    console.error(
      'Usage: node utils/sendPhotoUploadReminderEmails.js [--team-id <TEAM_ID> | --team-name <NAME> | --all] [--include-completed] [--force] [--dry-run]'
    );
    process.exit(1);
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(process.env.MONGO_URI);

  const summary = await sendPhotoUploadReminderEmails({
    teamId: args.teamId,
    teamName: args.teamName,
    onlyMissingPhotos: args.onlyMissingPhotos,
    force: args.force,
    dryRun: args.dryRun,
    useQueue: false
  });

  console.log('[Photo Reminder Dispatch Summary]', JSON.stringify(summary, null, 2));
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch(async (err) => {
    console.error('[Photo Reminder Dispatch Error]', err);
    try {
      await mongoose.disconnect();
    } catch {
      // ignore disconnect errors
    }
    process.exit(1);
  });
}

module.exports = {
  inspectTeamPhotoStatus,
  sendPhotoUploadReminderEmails,
  parseCliArgs
};
