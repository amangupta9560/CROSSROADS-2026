require('dotenv').config();
const mongoose = require('mongoose');
const EventTeam = require('../models/EventTeam');
const EmailLog = require('../models/EmailLog');
const {
  BRAND_NAME,
  FRONTEND_URL,
  getUniqueMemberEmails,
  generateScheduleExtensionEmailHtml,
  sendMailRoundRobin
} = require('./mailer');
const { enqueueBatchEmails } = require('./emailWorker');
const { buildRegistrationFilterQuery } = require('./queryBuilder');

const escapeRegex = (value) =>
  String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Send schedule postponement (26-27 Feb 2027) & registration extension (10 Feb 2027) notice
 * to existing registered teams (TO: Team Leader, CC: All Team Members).
 */
const sendScheduleExtensionEmails = async ({
  teamIds = [],
  teamId = '',
  teamName = '',
  filter = {},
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
  const scheduleUrl = `${FRONTEND_URL}/schedule`;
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

    if (!force) {
      const existingLog = await EmailLog.findOne({
        category: 'schedule_extension_notice',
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

    const ccMembers = getUniqueMemberEmails(team);
    const html = generateScheduleExtensionEmailHtml(team, { loginUrl, scheduleUrl });
    const subject = `${BRAND_NAME} Important Update: Registration Extended Till 10 Feb 2027 & Fest Dates (26–27 Feb 2027) – ${team.teamId}`;

    if (dryRun) {
      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        ccCount: ccMembers.length,
        status: 'dry_run_ready'
      });
      continue;
    }

    const emailPayload = {
      category: 'schedule_extension_notice',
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

/**
 * Send an isolated preview email to a single reviewer address without touching any registered user or EmailLog deduplication state.
 */
const sendScheduleExtensionPreviewEmail = async (previewEmail) => {
  const cleanEmail = String(previewEmail || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Valid preview email address is required');
  }

  const sampleTeam = {
    teamId: 'HIET/CR/2027/001',
    teamName: 'Sample Preview Squad',
    event: 'project-exhibition',
    teamSize: 3,
    leader: {
      name: 'Aman Gupta',
      email: cleanEmail
    },
    members: [
      { name: 'Riya Sharma', email: 'riya.member@example.com' },
      { name: 'Dev Verma', email: 'dev.member@example.com' }
    ]
  };

  const subject = `[PREVIEW] ${BRAND_NAME} Important Update: Registration Extended Till 10 Feb 2027 & Fest Dates (26–27 Feb 2027)`;
  const html = generateScheduleExtensionEmailHtml(sampleTeam);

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
    dryRun: false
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
    }
  }

  return args;
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  if (!args.previewTo && !args.teamId && !args.teamName && !args.all) {
    console.error(
      'Usage: node utils/sendScheduleExtensionEmails.js [--preview-to <EMAIL> | --team-id <TEAM_ID> | --team-name <NAME> | --all] [--force] [--dry-run]'
    );
    process.exit(1);
  }

  if (args.previewTo) {
    const previewRes = await sendScheduleExtensionPreviewEmail(args.previewTo);
    console.log('[Schedule Extension Preview]', JSON.stringify(previewRes, null, 2));
    return;
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(process.env.MONGO_URI);

  const summary = await sendScheduleExtensionEmails({
    teamId: args.teamId,
    teamName: args.teamName,
    force: args.force,
    dryRun: args.dryRun,
    useQueue: false
  });

  console.log('[Schedule Extension Dispatch Summary]', JSON.stringify(summary, null, 2));
  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch(async (err) => {
    console.error('[Schedule Extension Dispatch Error]', err);
    try {
      await mongoose.disconnect();
    } catch {
      // ignore disconnect errors
    }
    process.exit(1);
  });
}

module.exports = {
  sendScheduleExtensionEmails,
  sendScheduleExtensionPreviewEmail,
  parseCliArgs
};
