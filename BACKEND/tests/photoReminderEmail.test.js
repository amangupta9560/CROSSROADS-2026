const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-super-secret-key-crossroads-2027-unit-suite';

const {
  IDENTITY,
  buildResponsiveEmailDocument,
  generateProfilePhotoReminderEmailHtml
} = require('../utils/mailer');
const {
  inspectTeamPhotoStatus,
  sendPhotoUploadReminderEmails,
  parseCliArgs
} = require('../utils/sendPhotoUploadReminderEmails');
const EmailLog = require('../models/EmailLog');
const SiteSetting = require('../models/SiteSetting');
const { buildRegistrationFilterQuery } = require('../utils/queryBuilder');

test('Mailer IDENTITY reflects updated LinkedIn, Instagram, Email, and Fest Dates', () => {
  assert.equal(
    IDENTITY.linkedinUrl,
    'https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/'
  );
  assert.equal(IDENTITY.instagramUrl, 'https://www.instagram.com/hitech_college_');
  assert.equal(IDENTITY.instagramHandle, '@hitech_college_');
  assert.equal(IDENTITY.email, 'crossroads2k27@hietgroup.org');
  assert.equal(IDENTITY.festDates, '26-27 Feb 2027');
  assert.ok(IDENTITY.registrationWindow.includes('15 Dec 2026'));
  assert.ok(IDENTITY.registrationWindow.includes('10 Feb 2027'));
});

test('SiteSetting schema defaults use updated official LinkedIn and Instagram URLs', () => {
  assert.equal(
    SiteSetting.schema.path('socialLinks.instagramUrl').defaultValue,
    'https://www.instagram.com/hitech_college_'
  );
  assert.equal(
    SiteSetting.schema.path('socialLinks.linkedinUrl').defaultValue,
    'https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/'
  );
  assert.equal(
    SiteSetting.schema.path('socialLinks.officialEmail').defaultValue,
    'crossroads2k27@hietgroup.org'
  );
});

test('buildResponsiveEmailDocument renders updated social links and registration/event dates', () => {
  const html = buildResponsiveEmailDocument({
    badgeText: 'TEST NOTICE',
    title: 'Test Document',
    bodyHtml: '<p>Hello World</p>'
  });
  assert.ok(html.includes('https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/'));
  assert.ok(html.includes('https://www.instagram.com/hitech_college_'));
  assert.ok(html.includes('@hitech_college_'));
  assert.ok(html.includes('crossroads2k27@hietgroup.org'));
  assert.ok(html.includes('26-27 Feb 2027'));
  assert.ok(html.includes('15 Dec 2026'));
  assert.ok(html.includes('10 Feb 2027'));
});

test('inspectTeamPhotoStatus detects missing leader/member photos accurately', () => {
  const incompleteTeam = {
    leader: { name: 'Riya', photoUrl: 'https://res.cloudinary.com/demo/image/upload/leader.jpg' },
    members: [
      { name: 'Member One', photoUrl: 'https://res.cloudinary.com/demo/image/upload/m1.jpg' },
      { name: 'Member Two', photoUrl: '' }
    ]
  };
  const status1 = inspectTeamPhotoStatus(incompleteTeam);
  assert.equal(status1.hasLeaderPhoto, true);
  assert.equal(status1.uploadedMemberCount, 1);
  assert.equal(status1.totalMembersCount, 2);
  assert.equal(status1.missingMemberCount, 1);
  assert.equal(status1.hasMissing, true);

  const completeTeam = {
    leader: { name: 'Riya', photoUrl: 'https://res.cloudinary.com/demo/image/upload/leader.jpg' },
    members: [{ name: 'Member One', photoUrl: 'https://res.cloudinary.com/demo/image/upload/m1.jpg' }]
  };
  const status2 = inspectTeamPhotoStatus(completeTeam);
  assert.equal(status2.hasMissing, false);
});

test('generateProfilePhotoReminderEmailHtml renders leader & member status, instructions, and optional temp password', () => {
  const team = {
    teamId: 'HIET/CR/2027/050',
    teamName: 'Quantum <Coders>',
    event: 'hack-a-thon',
    leader: { name: 'Aman Gupta', email: 'aman@example.com', photoUrl: '' },
    members: [
      { name: 'Dev Sharma', photoUrl: 'https://res.cloudinary.com/demo/image/upload/dev.jpg' },
      { name: 'Sara Khan', photoUrl: '' }
    ]
  };

  const htmlWithTemp = generateProfilePhotoReminderEmailHtml({
    team,
    studentAccount: { mustChangePassword: true },
    tempPassword: 'Temp#1234',
    loginUrl: 'https://crossroads-hiet.netlify.app/student/login'
  });

  assert.ok(htmlWithTemp.includes('ACTION REQUIRED'));
  assert.ok(htmlWithTemp.includes('HIET/CR/2027/050'));
  assert.ok(htmlWithTemp.includes('Quantum &lt;Coders&gt;'));
  assert.ok(htmlWithTemp.includes('1 / 3 Uploaded'));
  assert.ok(htmlWithTemp.includes('Photo Pending'));
  assert.ok(htmlWithTemp.includes('Uploaded'));
  assert.ok(htmlWithTemp.includes('Temp#1234'));
  assert.ok(htmlWithTemp.includes('https://crossroads-hiet.netlify.app/student/login'));

  const htmlWithoutTemp = generateProfilePhotoReminderEmailHtml({
    team,
    studentAccount: { mustChangePassword: false },
    tempPassword: 'Temp#1234',
    loginUrl: 'https://crossroads-hiet.netlify.app/student/login'
  });
  assert.equal(htmlWithoutTemp.includes('Temp#1234'), false);
  assert.ok(htmlWithoutTemp.includes('Team ID + Email OTP'));
});

test('EmailLog enum, photo reminder helper, CLI parser, and admin route are wired properly', () => {
  assert.ok(EmailLog.schema.path('category').enumValues.includes('profile_photo_reminder'));
  assert.equal(typeof sendPhotoUploadReminderEmails, 'function');

  const parsed = parseCliArgs(['--all', '--dry-run', '--include-completed', '--force']);
  assert.deepEqual(parsed, {
    teamId: '',
    teamName: '',
    all: true,
    onlyMissingPhotos: false,
    force: true,
    dryRun: true
  });

  const adminRouter = require('../routes/adminRoutes');
  const routes = adminRouter.stack
    .filter((l) => l.route)
    .map((l) => ({
      path: l.route.path,
      methods: Object.keys(l.route.methods).map((m) => m.toUpperCase())
    }));
  assert.ok(routes.some((r) => r.path === '/teams/send-photo-reminders' && r.methods.includes('POST')));
});

test('buildRegistrationFilterQuery supports photoStatus missing and complete without clobbering search $or', () => {
  const missingQuery = buildRegistrationFilterQuery({ photoStatus: 'missing', search: 'Aman' });
  assert.ok(Array.isArray(missingQuery.$and));
  assert.equal(missingQuery.$and.length, 1);
  assert.ok(Array.isArray(missingQuery.$or));

  const completeQuery = buildRegistrationFilterQuery({ photoStatus: 'complete' });
  assert.ok(Array.isArray(completeQuery.$and));
  assert.equal(completeQuery.$and.length, 1);

  const allQuery = buildRegistrationFilterQuery({ photoStatus: 'all' });
  assert.equal(allQuery.$and, undefined);
});
