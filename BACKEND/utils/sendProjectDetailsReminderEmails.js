require('dotenv').config();
const mongoose = require('mongoose');
const EventTeam = require('../models/EventTeam');
const StudentAccount = require('../models/StudentAccount');
const EmailLog = require('../models/EmailLog');
const {
  BRAND_NAME,
  FRONTEND_URL,
  getUniqueMemberEmails,
  generateProjectDetailsReminderEmailHtml,
  sendMailRoundRobin
} = require('./mailer');
const {
  ensureStudentAccountForTeam,
  ensureRsvpRecordForTeam
} = require('./studentProvisioning');
const { enqueueBatchEmails } = require('./emailWorker');
const { PROJECT_EXHIBITION_EVENT } = require('./projectDetails');
const { buildRegistrationFilterQuery } = require('./queryBuilder');

const escapeRegex = (value) =>
  String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Check whether a Project Exhibition team has already submitted required project details.
 */
const hasSubmittedProjectDetails = (team) =>
  Boolean(
    team?.projectDetails?.title &&
      String(team.projectDetails.title).trim() &&
      team?.projectDetails?.githubUrl &&
      String(team.projectDetails.githubUrl).trim()
  );

/**
 * Send Project Exhibition dashboard submission reminder emails to registered teams
 * (TO: Team Leader, CC: All Team Members).
 */
const sendProjectDetailsReminderEmails = async ({
  teamIds = [],
  teamId = '',
  teamName = '',
  filter = {},
  onlyPendingProjects = true,
  force = false,
  dryRun = false,
  useQueue = false
} = {}) => {
  let query = { event: PROJECT_EXHIBITION_EVENT, status: { $ne: 'rejected' } };
  if (Array.isArray(teamIds) && teamIds.length > 0) {
    query = { _id: { $in: teamIds }, event: PROJECT_EXHIBITION_EVENT };
  } else if (teamId) {
    query = { teamId: String(teamId).trim(), event: PROJECT_EXHIBITION_EVENT };
  } else if (teamName) {
    query = { teamName: new RegExp(escapeRegex(teamName), 'i'), event: PROJECT_EXHIBITION_EVENT };
  } else if (filter && Object.keys(filter).length > 0) {
    query = {
      ...buildRegistrationFilterQuery(filter),
      event: PROJECT_EXHIBITION_EVENT,
      status: { $ne: 'rejected' }
    };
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

    const alreadySubmitted = hasSubmittedProjectDetails(team);
    if (onlyPendingProjects && alreadySubmitted) {
      skippedCount += 1;
      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        status: 'skipped',
        reason: 'Project details already submitted'
      });
      continue;
    }

    if (!force) {
      const existingLog = await EmailLog.findOne({
        category: 'project_details_reminder',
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

    const { account } = await ensureStudentAccountForTeam(team);
    await ensureRsvpRecordForTeam(team, account?._id);

    const tempPassword = account?.mustChangePassword ? StudentAccount.DEFAULT_TEMP_PASSWORD : '';
    // Keep leader's one-time temporary password strictly private (never expose in member CCs)
    const ccMembers = tempPassword ? [] : getUniqueMemberEmails(team);
    const html = generateProjectDetailsReminderEmailHtml({
      team,
      studentAccount: account,
      tempPassword,
      loginUrl
    });
    const subject = `${BRAND_NAME} Action Required: Submit Project Exhibition Details in Dashboard (${team.teamId})`;

    if (dryRun) {
      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        ccMembers,
        loginUrl,
        includesDefaultTempPassword: Boolean(tempPassword),
        status: 'dry_run_ready'
      });
      continue;
    }

    const emailPayload = {
      category: 'project_details_reminder',
      to: [leaderEmail],
      cc: ccMembers,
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
        ccCount: ccMembers.length,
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
        ...(ccMembers.length > 0 ? { cc: ccMembers } : {}),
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
        ccCount: ccMembers.length,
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
        ccCount: ccMembers.length,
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

const sendProjectDetailsReminderPreviewEmail = async (previewEmail) => {
  const cleanEmail = String(previewEmail || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Valid preview email address is required');
  }

  const sampleTeam = {
    teamId: 'HIET/CR/2027/010',
    teamName: 'Sample Project Squad',
    event: PROJECT_EXHIBITION_EVENT,
    teamSize: 2,
    leader: {
      name: 'Team Leader',
      email: cleanEmail
    },
    members: [{ name: 'Squad Member', email: 'member@example.com' }]
  };

  const subject = `[PREVIEW] ${BRAND_NAME} Action Required: Submit Project Exhibition Details in Dashboard`;
  const html = generateProjectDetailsReminderEmailHtml({
    team: sampleTeam,
    studentAccount: { mustChangePassword: true },
    tempPassword: StudentAccount.DEFAULT_TEMP_PASSWORD
  });

  const dispatch = await sendMailRoundRobin({
    to: cleanEmail,
    subject,
    html
  });

  return {
    previewTo: cleanEmail,
    subject,
    sentVia: dispatch.sentVia || '',
    messageId: dispatch.info?.messageId || ''
  };
};

function parseCliArgs(argv) {
  const args = {
    teamId: '',
    teamName: '',
    previewTo: '',
    all: false,
    force: false,
    dryRun: false,
    includeSubmitted: false
  };

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--team-id' && argv[i + 1]) {
      args.teamId = String(argv[++i]).trim();
    } else if (token === '--team-name' && argv[i + 1]) {
      args.teamName = String(argv[++i]).trim();
    } else if (token === '--preview-to' && argv[i + 1]) {
      args.previewTo = String(argv[++i]).trim();
    } else if (token === '--all') {
      args.all = true;
    } else if (token === '--force') {
      args.force = true;
    } else if (token === '--dry-run') {
      args.dryRun = true;
    } else if (token === '--include-submitted') {
      args.includeSubmitted = true;
    }
  }

  return args;
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  if (!args.previewTo && !args.teamId && !args.teamName && !args.all) {
    console.error(
      'Usage: node utils/sendProjectDetailsReminderEmails.js [--preview-to <EMAIL> | --team-id <TEAM_ID> | --team-name <NAME> | --all] [--include-submitted] [--force] [--dry-run]'
    );
    process.exit(1);
  }

  if (args.previewTo) {
    const previewRes = await sendProjectDetailsReminderPreviewEmail(args.previewTo);
    console.log('[Project Details Reminder Preview]', JSON.stringify(previewRes, null, 2));
    return;
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(process.env.MONGO_URI);

  const summary = await sendProjectDetailsReminderEmails({
    teamId: args.teamId,
    teamName: args.teamName,
    onlyPendingProjects: !args.includeSubmitted,
    force: args.force,
    dryRun: args.dryRun,
    useQueue: false
  });

  console.log('[Project Details Reminder Dispatch Summary]', JSON.stringify(summary, null, 2));
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch(async (err) => {
    console.error('[Project Details Reminder Dispatch Error]', err);
    try {
      await mongoose.disconnect();
    } catch {
      // ignore disconnect errors
    }
    process.exit(1);
  });
}

module.exports = {
  hasSubmittedProjectDetails,
  sendProjectDetailsReminderEmails,
  sendProjectDetailsReminderPreviewEmail,
  parseCliArgs
};
