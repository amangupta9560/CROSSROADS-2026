const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-super-secret-key-crossroads-2027-unit-suite';

const { generateScheduleExtensionEmailHtml } = require('../utils/mailer');
const {
  sendScheduleExtensionEmails,
  sendScheduleExtensionPreviewEmail,
  parseCliArgs
} = require('../utils/sendScheduleExtensionEmails');
const EmailLog = require('../models/EmailLog');

test('generateScheduleExtensionEmailHtml renders extended 10 Feb deadline, 26-27 Feb fest dates, and unified team roster', () => {
  const html = generateScheduleExtensionEmailHtml({
    teamId: 'HIET/CR/2027/099',
    teamName: 'Orbit <Squad>',
    event: 'project-exhibition',
    teamSize: 2,
    leader: { name: 'Aman Gupta', email: 'aman@example.com' },
    members: [{ name: 'Riya Sharma', email: 'riya@example.com' }]
  });

  assert.ok(html.includes('IMPORTANT SCHEDULE UPDATE'));
  assert.ok(html.includes('10 February 2027'));
  assert.ok(html.includes('26–27 February 2027'));
  assert.ok(html.includes('HIET/CR/2027/099'));
  assert.ok(html.includes('Orbit &lt;Squad&gt;'));
  assert.ok(html.includes('Riya Sharma'));
  assert.ok(html.includes('Confirmed &amp; Active'));
  assert.ok(html.includes('/student/login'));
  assert.ok(html.includes('/schedule'));
});

test('Schedule extension EmailLog enum, CLI parser, helpers, and admin route are configured', () => {
  assert.ok(EmailLog.schema.path('category').enumValues.includes('schedule_extension_notice'));
  assert.equal(typeof sendScheduleExtensionEmails, 'function');
  assert.equal(typeof sendScheduleExtensionPreviewEmail, 'function');

  assert.deepEqual(
    parseCliArgs(['--preview-to', 'ag0567688@gmail.com']),
    {
      teamId: '',
      teamName: '',
      previewTo: 'ag0567688@gmail.com',
      all: false,
      force: false,
      dryRun: false
    }
  );

  assert.deepEqual(
    parseCliArgs(['--all', '--dry-run', '--force']),
    {
      teamId: '',
      teamName: '',
      previewTo: '',
      all: true,
      force: true,
      dryRun: true
    }
  );

  const adminRouter = require('../routes/adminRoutes');
  const routes = adminRouter.stack
    .filter((l) => l.route)
    .map((l) => ({
      path: l.route.path,
      methods: Object.keys(l.route.methods).map((m) => m.toUpperCase())
    }));
  assert.ok(routes.some((r) => r.path === '/teams/send-schedule-extension' && r.methods.includes('POST')));
});
