require('dotenv').config();
const mongoose = require('mongoose');
const EventTeam = require('../models/EventTeam');
const StudentAccount = require('../models/StudentAccount');
const EmailLog = require('../models/EmailLog');
const {
  BRAND_NAME,
  FRONTEND_URL,
  generateStudentPortalInviteEmailHtml,
  sendMailRoundRobin
} = require('./mailer');
const {
  ensureStudentAccountForTeam,
  ensureRsvpRecordForTeam
} = require('./studentProvisioning');

function parseCliArgs(argv) {
  const args = {
    teamId: '',
    teamName: '',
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
  if (!args.teamId && !args.teamName && !args.all) {
    console.error(
      'Usage: node utils/sendStudentOnboardingEmails.js [--team-id <TEAM_ID> | --team-name <NAME> | --all] [--force] [--dry-run]'
    );
    process.exit(1);
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  await mongoose.connect(process.env.MONGO_URI);

  const filter = {};
  if (args.teamId) {
    filter.teamId = args.teamId;
  } else if (args.teamName) {
    filter.teamName = new RegExp(args.teamName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }

  const teams = await EventTeam.find(filter).sort({ createdAt: 1 });
  if (teams.length === 0) {
    console.log('[Onboarding Dispatch] No matching teams found for filter:', filter);
    await mongoose.disconnect();
    return;
  }

  const loginUrl = `${FRONTEND_URL}/student/login`;
  const results = [];

  for (const team of teams) {
    const leaderEmail = String(team.leader?.email || '').trim().toLowerCase();
    if (!leaderEmail) {
      results.push({ teamId: team.teamId, teamName: team.teamName, status: 'skipped', reason: 'Missing leader email' });
      continue;
    }

    // Deduplicate unless --force is specified
    if (!args.force) {
      const existingSent = await EmailLog.findOne({
        category: 'student_portal_onboarding',
        status: 'sent',
        teamRef: team._id
      }).lean();
      if (existingSent) {
        results.push({
          teamId: team.teamId,
          teamName: team.teamName,
          leaderEmail,
          status: 'skipped',
          reason: `Already sent at ${existingSent.sentAt?.toISOString?.() || existingSent.createdAt}`
        });
        continue;
      }
    }

    // Ensure StudentAccount & RSVPRecord exist idempotently (never resets updated passwords)
    const { account } = await ensureStudentAccountForTeam(team);
    await ensureRsvpRecordForTeam(team);

    const tempPassword = account?.mustChangePassword ? StudentAccount.DEFAULT_TEMP_PASSWORD : '';
    const html = generateStudentPortalInviteEmailHtml({
      team,
      studentAccount: account,
      tempPassword,
      loginUrl
    });

    const subject = `${BRAND_NAME} Student Dashboard Portal Access – ${team.teamName} (${team.teamId})`;

    if (args.dryRun) {
      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        loginUrl,
        includesDefaultTempPassword: Boolean(tempPassword),
        status: 'dry_run_ready'
      });
      continue;
    }

    // Send strictly to Registered Team Leader (no teammate CC so temp credentials stay private)
    const log = await EmailLog.create({
      category: 'student_portal_onboarding',
      status: 'sending',
      to: [leaderEmail],
      cc: [],
      subject,
      html,
      teamId: team.teamId,
      teamRef: team._id,
      event: team.event,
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

      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        loginUrl,
        includesDefaultTempPassword: Boolean(tempPassword),
        status: 'sent',
        sentVia: dispatch.sentVia,
        messageId: dispatch.info?.messageId || ''
      });
    } catch (err) {
      log.status = 'failed';
      log.lastError = err.message || 'SMTP dispatch failed';
      await log.save();

      results.push({
        teamId: team.teamId,
        teamName: team.teamName,
        leaderEmail,
        status: 'failed',
        error: err.message
      });
    }
  }

  console.log('[Onboarding Dispatch Results]', JSON.stringify(results, null, 2));
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('[Onboarding Dispatch Error]', err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
