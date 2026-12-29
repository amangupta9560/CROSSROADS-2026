const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Coordinator = require('../models/Coordinator');
const EmailLog = require('../models/EmailLog');
const { loadCoordinatorConfigs } = require('./seedCoordinators');
const { EVENT_CATALOG } = require('./eventCatalog');
const {
  BRAND_NAME,
  FRONTEND_URL,
  getEventDisplay,
  generateCoordinatorPortalInviteEmailHtml,
  sendMailRoundRobin
} = require('./mailer');

function parseCliArgs(argv) {
  const args = {
    email: '',
    toOverride: '',
    file: '',
    all: false,
    force: false,
    dryRun: false
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--email' && argv[i + 1]) {
      args.email = String(argv[++i]).trim().toLowerCase();
    } else if (token === '--to-override' && argv[i + 1]) {
      args.toOverride = String(argv[++i]).trim().toLowerCase();
    } else if (token === '--file' && argv[i + 1]) {
      args.file = String(argv[++i]).trim();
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

const resolveAssignedEventsMeta = (eventIds = []) =>
  eventIds.map(
    (id) =>
      EVENT_CATALOG[id] || {
        id,
        name: getEventDisplay(id),
        category: 'Fest Event',
        teamSizeRule: 'As per Rules',
        timing: '26 Feb & 27 Feb 2027',
        venue: 'HIET Ghaziabad Campus'
      }
  );

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  if (!args.email && !args.all) {
    console.error(
      'Usage: node utils/sendCoordinatorOnboardingEmails.js [--email <COORDINATOR_EMAIL> | --all] [--to-override <EMAIL>] [--file <CONFIG_PATH>] [--force] [--dry-run]'
    );
    process.exit(1);
  }

  if (args.all && args.toOverride) {
    throw new Error('--to-override can only be used with a single --email target (safety guard against spamming override inbox)');
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  const configEntries = loadCoordinatorConfigs(args.file || null);
  const passwordByEmail = new Map(
    configEntries.map((entry) => [
      String(entry?.email || '').trim().toLowerCase(),
      String(entry?.password || '')
    ])
  );

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000, family: 4 });

  const filter = { isActive: true };
  if (args.email) {
    filter.email = args.email;
  }

  const coordinators = await Coordinator.find(filter).sort({ name: 1 }).lean();
  if (coordinators.length === 0) {
    console.log('[Coordinator Onboarding] No matching active coordinator accounts found for filter:', filter);
    await mongoose.disconnect();
    return;
  }

  const loginUrl = `${FRONTEND_URL}/coordinator/login`;
  const results = [];

  for (const coord of coordinators) {
    const coordEmail = String(coord.email || '').trim().toLowerCase();
    const recipientEmail = args.toOverride || coordEmail;
    const isPreviewOverride = Boolean(args.toOverride && args.toOverride !== coordEmail);

    if (!recipientEmail || !recipientEmail.includes('@')) {
      results.push({ email: coordEmail, status: 'skipped', reason: 'Invalid target email' });
      continue;
    }

    if (!args.force && !isPreviewOverride) {
      const existingSent = await EmailLog.findOne({
        category: 'coordinator_portal_onboarding',
        status: 'sent',
        to: coordEmail
      }).lean();
      if (existingSent) {
        results.push({
          email: coordEmail,
          name: coord.name,
          status: 'skipped',
          reason: `Already sent at ${existingSent.sentAt?.toISOString?.() || existingSent.createdAt}`
        });
        continue;
      }
    }

    const assignedEvents = resolveAssignedEventsMeta(coord.eventIds || []);
    const eventNamesLabel = assignedEvents.map((ev) => ev.name).join(' & ') || 'Event';
    const assignedPassword = passwordByEmail.get(coordEmail) || '';

    const html = generateCoordinatorPortalInviteEmailHtml({
      coordinator: coord,
      initialPassword: assignedPassword,
      assignedEvents,
      loginUrl
    });

    const subject = `${BRAND_NAME} Coordinator Portal Access – ${eventNamesLabel} (${coord.name})`;

    if (args.dryRun) {
      results.push({
        coordinatorName: coord.name,
        coordinatorEmail: coordEmail,
        deliveredTo: recipientEmail,
        isPreviewOverride,
        eventIds: coord.eventIds,
        includesPassword: Boolean(assignedPassword),
        loginUrl,
        status: 'dry_run_ready'
      });
      continue;
    }

    const log = await EmailLog.create({
      category: 'coordinator_portal_onboarding',
      status: 'sending',
      to: [recipientEmail],
      cc: [],
      subject,
      html,
      event: coord.eventIds?.[0] || '',
      attempts: 1
    });

    try {
      const dispatch = await sendMailRoundRobin({
        to: recipientEmail,
        subject,
        html
      });

      log.status = 'sent';
      log.sentVia = dispatch.sentVia || '';
      log.messageId = dispatch.info?.messageId || '';
      log.sentAt = new Date();
      await log.save();

      results.push({
        coordinatorName: coord.name,
        coordinatorEmail: coordEmail,
        deliveredTo: recipientEmail,
        isPreviewOverride,
        eventIds: coord.eventIds,
        includesPassword: Boolean(assignedPassword),
        loginUrl,
        status: 'sent',
        sentVia: dispatch.sentVia,
        messageId: dispatch.info?.messageId || ''
      });
    } catch (err) {
      log.status = 'failed';
      log.lastError = err.message || 'SMTP dispatch failed';
      await log.save();

      results.push({
        coordinatorName: coord.name,
        coordinatorEmail: coordEmail,
        deliveredTo: recipientEmail,
        status: 'failed',
        error: err.message
      });
    }
  }

  console.log('[Coordinator Onboarding Results]', JSON.stringify(results, null, 2));
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('[Coordinator Onboarding Error]', err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
