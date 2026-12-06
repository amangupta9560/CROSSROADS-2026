const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-super-secret-key-crossroads-2027-unit-suite';

const StudentAccount = require('../models/StudentAccount');
const {
  isSoloEvent,
  isWithinPermittedRsvpPeriod,
  resolveRsvpDeadlines,
  signRsvpActionToken,
  verifyRsvpActionToken,
  buildInitialParticipantResponses,
  evaluateTeamEligibility,
  computeStudentDisplayRsvpStatus,
  validateParticipantFields
} = require('../utils/rsvpDomain');
const { evaluateTeamCampaignEligibility } = require('../utils/rsvpScheduler');
const { requireStudentPasswordChanged } = require('../middleware/studentAuth');
const { resolveAuthorizedEvent } = require('../middleware/coordinatorAuth');
const {
  generateRegistrationConfirmationHtml,
  generateStudentPortalInviteEmailHtml,
  generateCoordinatorPortalInviteEmailHtml,
  generateRsvpCampaignEmailHtml,
  generateRsvpConfirmationEmailHtml,
  generateStudentPasswordChangedEmailHtml
} = require('../utils/mailer');
const { buildAttendanceSheetPdf } = require('../utils/attendancePdf');
const { buildAttendanceWorkbook, buildRsvpExportWorkbook } = require('../utils/rsvpExcel');

test('StudentAccount password hashing and complexity enforcement', () => {
  const defaultHash = StudentAccount.hashPassword(StudentAccount.DEFAULT_TEMP_PASSWORD);
  assert.notEqual(defaultHash, StudentAccount.DEFAULT_TEMP_PASSWORD);

  const account = new StudentAccount({
    email: 'leader@college.edu',
    passwordHash: defaultHash
  });
  assert.equal(account.verifyPassword(StudentAccount.DEFAULT_TEMP_PASSWORD), true);
  assert.equal(account.verifyPassword('WrongPassword!1'), false);

  assert.equal(StudentAccount.validatePasswordStrength('Crossroads@2027').valid, false);
  assert.equal(StudentAccount.validatePasswordStrength('short@1A').valid, true);
  assert.equal(StudentAccount.validatePasswordStrength('weak').valid, false);
  assert.equal(StudentAccount.validatePasswordStrength('nouppercase1@').valid, false);
  assert.equal(StudentAccount.validatePasswordStrength('NOLOWERCASE1@').valid, false);
  assert.equal(StudentAccount.validatePasswordStrength('NoDigitsHere@').valid, false);
  assert.equal(StudentAccount.validatePasswordStrength('NoSpecialChar1A').valid, false);
  assert.equal(StudentAccount.validatePasswordStrength('Password@1234').valid, true);
});

test('OTP & reset token SHA-256 constant-time verification', () => {
  const otp = '482915';
  const digest = StudentAccount.hashSecretToken(otp);
  assert.notEqual(digest, otp);
  assert.equal(StudentAccount.verifySecretToken(otp, digest), true);
  assert.equal(StudentAccount.verifySecretToken('482916', digest), false);
});

test('RSVP permitted IST date bounds strictly enforce Jan 25 – Feb 2, 2027', () => {
  assert.equal(isWithinPermittedRsvpPeriod('2027-01-24T23:59:59+05:30'), false);
  assert.equal(isWithinPermittedRsvpPeriod('2027-01-25T00:00:00+05:30'), true);
  assert.equal(isWithinPermittedRsvpPeriod('2027-01-29T12:00:00+05:30'), true);
  assert.equal(isWithinPermittedRsvpPeriod('2027-02-02T23:59:59+05:30'), true);
  assert.equal(isWithinPermittedRsvpPeriod('2027-02-03T00:00:00+05:30'), false);
  assert.equal(isWithinPermittedRsvpPeriod('2026-12-05T14:00:00+05:30'), false);

  const deadlines = resolveRsvpDeadlines(
    {
      rsvpConfig: {
        campaignStartIst: '2027-01-20T00:00:00+05:30',
        campaignEndIst: '2027-02-05T23:59:59+05:30',
        submissionDeadlineIst: '2027-02-10T23:59:59+05:30'
      }
    },
    new Date('2027-01-28T10:00:00+05:30')
  );

  // Clamped safely inside [Jan 25 .. Feb 2]
  assert.equal(deadlines.campaignStart.toISOString(), new Date('2027-01-25T00:00:00+05:30').toISOString());
  assert.equal(deadlines.campaignEnd.toISOString(), new Date('2027-02-02T23:59:59+05:30').toISOString());
  assert.equal(deadlines.submissionDeadline.toISOString(), new Date('2027-02-02T23:59:59+05:30').toISOString());
  assert.equal(deadlines.isCampaignWindowActive, true);
  assert.equal(deadlines.isSubmissionWindowActive, true);
});

test('Signed RSVP action JWT binds registration, email, participant, and rejects tampering', () => {
  const token = signRsvpActionToken({
    registrationId: '65a000000000000000000001',
    teamId: 'HIET/CR/2027/012',
    leaderEmail: 'leader@hiet.org',
    participantId: 'MBR-ABC123',
    action: 'replace',
    roundNumber: 1
  });

  const decoded = verifyRsvpActionToken(token);
  assert.ok(decoded);
  assert.equal(decoded.teamId, 'HIET/CR/2027/012');
  assert.equal(decoded.participantId, 'MBR-ABC123');
  assert.equal(decoded.action, 'replace');

  const forged = jwt.sign({ purpose: 'other', registrationId: '1' }, process.env.JWT_SECRET);
  assert.equal(verifyRsvpActionToken(forged), null);
  assert.equal(verifyRsvpActionToken(`${token}tampered`), null);
});

test('Team eligibility evaluator enforces min team size and leader non-attendance flags', () => {
  const nukkadTeam = {
    _id: '65a000000000000000000002',
    teamId: 'HIET/CR/2027/050',
    teamName: 'Stage Rebels',
    event: 'nukkad-natak', // min 5, max 8
    teamSize: 5,
    status: 'verified',
    leader: { name: 'Leader One', email: 'l1@test.edu', mobile: '9876543210' },
    members: [
      { memberId: 'M1', name: 'M1', email: 'm1@t.edu', mobile: '9876543211' },
      { memberId: 'M2', name: 'M2', email: 'm2@t.edu', mobile: '9876543212' },
      { memberId: 'M3', name: 'M3', email: 'm3@t.edu', mobile: '9876543213' },
      { memberId: 'M4', name: 'M4', email: 'm4@t.edu', mobile: '9876543214' }
    ]
  };

  assert.equal(isSoloEvent('code-puzzle'), true);
  assert.equal(isSoloEvent('nukkad-natak'), false);

  const initial = buildInitialParticipantResponses(nukkadTeam);
  assert.equal(initial.length, 5);
  assert.equal(initial[0].participantRole, 'leader');

  const underMin = initial.map((p, idx) => ({
    ...p,
    attendanceStatus: idx < 3 ? 'will_attend' : 'will_not_attend'
  }));
  const resUnder = evaluateTeamEligibility({
    eventId: 'nukkad-natak',
    participantResponses: underMin,
    teamStatus: 'verified'
  });
  assert.equal(resUnder.confirmedParticipantCount, 3);
  assert.equal(resUnder.eligibilityStatus, 'requires_admin_review');

  const leaderAbsent = initial.map((p, idx) => ({
    ...p,
    attendanceStatus: idx === 0 ? 'will_not_attend' : 'will_attend'
  }));
  const resLeaderOut = evaluateTeamEligibility({
    eventId: 'nukkad-natak',
    participantResponses: leaderAbsent,
    teamStatus: 'verified'
  });
  assert.equal(resLeaderOut.eligibilityStatus, 'requires_admin_review');

  const validAll = initial.map((p) => ({
    ...p,
    attendanceStatus: 'will_attend'
  }));
  const resValid = evaluateTeamEligibility({
    eventId: 'nukkad-natak',
    participantResponses: validAll,
    teamStatus: 'verified'
  });
  assert.equal(resValid.confirmedParticipantCount, 5);
  assert.equal(resValid.eligibilityStatus, 'eligible');
});

test('Three-round campaign prerequisite progression & display status transitions', () => {
  const team = {
    teamId: 'HIET/CR/2027/099',
    leader: { email: 'lead@hiet.org' },
    status: 'pending'
  };

  assert.equal(evaluateTeamCampaignEligibility(team, { currentRound: 0 }, 2).eligible, false);
  assert.equal(evaluateTeamCampaignEligibility(team, { currentRound: 1, round1InitiatedAt: new Date() }, 2).eligible, true);
  assert.equal(evaluateTeamCampaignEligibility(team, { currentRound: 1, round1InitiatedAt: new Date() }, 3).eligible, false);
  assert.equal(evaluateTeamCampaignEligibility(team, { currentRound: 2, round2InitiatedAt: new Date() }, 3).eligible, true);
  assert.equal(evaluateTeamCampaignEligibility({ ...team, status: 'rejected' }, { currentRound: 0 }, 1).eligible, false);

  const dispNotInit = computeStudentDisplayRsvpStatus({
    rsvpRecord: { currentRound: 0, status: 'not_initiated' },
    settings: {},
    now: new Date('2027-01-26T10:00:00+05:30')
  });
  assert.equal(dispNotInit.label, 'Not Initiated');

  const dispSubmitted = computeStudentDisplayRsvpStatus({
    rsvpRecord: {
      currentRound: 1,
      status: 'submitted',
      eligibilityStatus: 'eligible',
      initialSubmittedAt: new Date('2027-01-26T11:00:00+05:30')
    },
    settings: {},
    now: new Date('2027-01-27T10:00:00+05:30')
  });
  assert.equal(dispSubmitted.label, 'RSVP Submitted');
});

test('Middleware enforces mustChangePassword gate and coordinator event isolation', () => {
  let statusSent = 0;
  let jsonSent = null;
  const mockRes = () => ({
    status(s) {
      statusSent = s;
      return this;
    },
    json(body) {
      jsonSent = body;
      return this;
    }
  });

  let nextCalled = false;
  requireStudentPasswordChanged(
    { student: { mustChangePassword: true, scope: 'password_change_only' } },
    mockRes(),
    () => { nextCalled = true; }
  );
  assert.equal(nextCalled, false);
  assert.equal(statusSent, 403);
  assert.equal(jsonSent.code, 'PASSWORD_CHANGE_REQUIRED');

  statusSent = 0;
  jsonSent = null;
  const resolvedDenied = resolveAuthorizedEvent(
    { coordinator: { eventIds: ['code-puzzle'] } },
    mockRes(),
    'robo-race'
  );
  assert.equal(resolvedDenied, null);
  assert.equal(statusSent, 403);
  assert.equal(jsonSent.code, 'EVENT_ACCESS_DENIED');
});

test('Email builders include temp password ONLY for new accounts and omit passwords on change emails', () => {
  const sampleTeam = {
    _id: '65a000000000000000000003',
    teamId: 'HIET/CR/2027/012',
    teamName: 'Smart sphere',
    event: 'project-exhibition',
    teamSize: 1,
    leader: { name: 'MAHI SAGAR', email: 'mahisagar656@gmail.com', mobile: '9821112564' },
    members: []
  };

  const newHtml = generateRegistrationConfirmationHtml(sampleTeam, {
    isNewStudentAccount: true,
    tempPassword: StudentAccount.DEFAULT_TEMP_PASSWORD
  });
  assert.ok(newHtml.includes('Crossroads@2027'));
  assert.ok(newHtml.includes('/student/login'));

  const existingHtml = generateRegistrationConfirmationHtml(sampleTeam, {
    isNewStudentAccount: false,
    tempPassword: ''
  });
  assert.equal(existingHtml.includes('Crossroads@2027'), false);

  const changedHtml = generateStudentPasswordChangedEmailHtml({
    email: 'mahisagar656@gmail.com',
    changedAtIst: '25 Jan 2027 IST'
  });
  assert.equal(changedHtml.includes('MySecretPassword@99'), false);
  assert.ok(changedHtml.includes('new password is never included'));

  const rsvpCampaignHtml = generateRsvpCampaignEmailHtml({
    team: sampleTeam,
    rsvpRecord: {
      currentRound: 1,
      participantResponses: buildInitialParticipantResponses(sampleTeam)
    },
    roundNumber: 1,
    participantActionLinks: { LEADER: { willAttendUrl: 'https://example.com', willNotAttendUrl: 'https://example.com' } }
  });
  assert.ok(rsvpCampaignHtml.includes('I Will Attend'));
  assert.equal(rsvpCampaignHtml.includes('Replace Member'), false); // Leader/Solo cannot replace self!

  const rsvpConfHtml = generateRsvpConfirmationEmailHtml({
    team: sampleTeam,
    rsvpRecord: {
      currentRound: 1,
      eligibilityStatus: 'eligible',
      participantResponses: buildInitialParticipantResponses(sampleTeam).map((p) => ({
        ...p,
        attendanceStatus: 'will_attend'
      }))
    }
  });
  assert.ok(rsvpConfHtml.includes('Your RSVP response has been successfully recorded.'));

  const onboardingNewHtml = generateStudentPortalInviteEmailHtml({
    team: {
      ...sampleTeam,
      teamId: 'HIET/CR/2027/010',
      teamName: 'RESEARCH RADIANCE',
      teamSize: 4,
      members: [{ name: 'Member A', email: 'm@example.com' }]
    },
    studentAccount: { mustChangePassword: true },
    tempPassword: StudentAccount.DEFAULT_TEMP_PASSWORD
  });
  assert.ok(onboardingNewHtml.includes('Crossroads@2027'));
  assert.ok(onboardingNewHtml.includes('STUDENT DASHBOARD PORTAL LAUNCHED'));
  assert.ok(onboardingNewHtml.includes('/student/login'));

  const onboardingUpdatedHtml = generateStudentPortalInviteEmailHtml({
    team: sampleTeam,
    studentAccount: { mustChangePassword: false },
    tempPassword: StudentAccount.DEFAULT_TEMP_PASSWORD
  });
  assert.equal(onboardingUpdatedHtml.includes('Crossroads@2027'), false);
  assert.ok(onboardingUpdatedHtml.includes('Personal password already set'));
});

test('Attendance PDF & Excel + 7-sheet RSVP Export sanitize formula cells and redact Coordinator audit details', async () => {
  const sampleConfirmedTeams = [
    {
      teamId: 'HIET/CR/2027/020',
      teamName: '=CMD|calc',
      college: 'HIET Ghaziabad',
      course: 'B.Tech',
      branch: 'CSE',
      year: '3rd Year',
      event: 'project-exhibition',
      teamSize: 1,
      leader: { name: 'Tester One', email: 't1@hiet.org', mobile: '9876543210' },
      confirmedParticipants: [
        {
          participantId: 'LEADER',
          name: 'Tester One',
          email: 't1@hiet.org',
          mobile: '9876543210',
          college: 'HIET Ghaziabad',
          role: 'Leader',
          isLeader: true,
          replacementStatus: 'none'
        }
      ]
    }
  ];

  const pdfBuf = await buildAttendanceSheetPdf({
    teams: sampleConfirmedTeams,
    eventId: 'project-exhibition',
    datasetMode: 'rsvp_confirmed',
    snapshotVersion: 2
  });
  assert.ok(Buffer.isBuffer(pdfBuf));
  assert.equal(pdfBuf.subarray(0, 5).toString('utf8'), '%PDF-');

  const attWb = await buildAttendanceWorkbook({
    teams: sampleConfirmedTeams,
    eventId: 'project-exhibition',
    datasetMode: 'rsvp_confirmed',
    snapshotVersion: 2
  });
  const attSheet = attWb.worksheets[0];
  assert.ok(attSheet);
  // Formula-injection prefix check ('=CMD|calc)
  const teamNameCellVal = attSheet.getRow(5).getCell(3).value;
  assert.equal(String(teamNameCellVal).startsWith("'="), true);
  // Present & Signature blank columns
  assert.equal(attSheet.getRow(5).getCell(8).value, '');
  assert.equal(attSheet.getRow(5).getCell(9).value, '');

  const coordRsvpWb = await buildRsvpExportWorkbook({
    scopeLabel: 'Project Exhibition',
    rows: [],
    verificationLogs: [],
    modificationLogs: [
      {
        teamId: 'HIET/CR/2027/020',
        eventId: 'project-exhibition',
        modificationType: 'admin_correction',
        modifiedBy: 'secret-admin@hiet.org',
        modificationReason: 'Internal admin note',
        modifiedAt: new Date()
      }
    ],
    includeSensitiveAudit: false
  });
  assert.equal(coordRsvpWb.worksheets.length, 7);
  const repHeaders = coordRsvpWb.getWorksheet('Replacement History').getRow(3).values;
  assert.equal(repHeaders.includes('Modified By'), false);
  assert.equal(repHeaders.includes('Reason'), false);

  const memberCheck = validateParticipantFields({
    name: 'Valid Student',
    email: 'valid@student.edu',
    mobile: '9876543210',
    college: 'OTHER',
    customCollege: 'Delhi Technological University',
    course: 'B.Tech',
    year: '2nd Year'
  });
  assert.equal(memberCheck.ok, true);
  assert.equal(memberCheck.cleaned.college, 'Delhi Technological University');
});

test('All required Student, Admin RSVP, and Coordinator RSVP routes are mounted cleanly', () => {
  const extractRoutes = (router) =>
    router.stack
      .filter((layer) => layer.route)
      .map((layer) => ({
        path: layer.route.path,
        methods: Object.keys(layer.route.methods).map((m) => m.toUpperCase())
      }));

  const studentRouter = require('../routes/studentRoutes');
  const adminRouter = require('../routes/adminRoutes');
  const coordRouter = require('../routes/coordinatorRoutes');

  const sRoutes = extractRoutes(studentRouter);
  const aRoutes = extractRoutes(adminRouter);
  const cRoutes = extractRoutes(coordRouter);

  [
    '/login',
    '/login/team-id',
    '/verify-otp',
    '/change-password',
    '/forgot-password',
    '/reset-password',
    '/logout',
    '/dashboard',
    '/registrations',
    '/registrations/:id',
    '/registrations/:id/members',
    '/registrations/:id/members/:memberId',
    '/announcements',
    '/event-schedule',
    '/registrations/:id/rsvp',
    '/registrations/:id/rsvp/submit',
    '/registrations/:id/rsvp/verify',
    '/registrations/:id/rsvp/history'
  ].forEach((expectedPath) => {
    assert.ok(sRoutes.some((r) => r.path === expectedPath), `Missing student route: ${expectedPath}`);
  });

  [
    '/rsvp/dashboard',
    '/rsvp/registrations',
    '/rsvp/registrations/:id',
    '/rsvp/registrations/:id/correction',
    '/rsvp/campaigns/preview',
    '/rsvp/campaigns/send',
    '/rsvp/campaigns/schedule',
    '/rsvp/campaigns',
    '/rsvp/campaigns/:id/retry',
    '/rsvp/email-logs',
    '/rsvp/export',
    '/rsvp/attendance-sheet',
    '/rsvp/attendance-excel',
    '/rsvp/attendance-snapshot'
  ].forEach((expectedPath) => {
    assert.ok(aRoutes.some((r) => r.path === expectedPath), `Missing admin route: ${expectedPath}`);
  });

  [
    '/rsvp/dashboard',
    '/rsvp/registrations',
    '/rsvp/registrations/:id',
    '/rsvp/export',
    '/rsvp/attendance-sheet',
    '/rsvp/attendance-excel'
  ].forEach((expectedPath) => {
    const match = cRoutes.find((r) => r.path === expectedPath);
    assert.ok(match, `Missing coordinator route: ${expectedPath}`);
    assert.deepEqual(match.methods, ['GET']); // Strictly Read-Only!
  });
});

test('Legacy EventTeam member subdocuments preserve persistent deterministic memberIds', async () => {
  const EventTeam = require('../models/EventTeam');
  const { ensureTeamMembersHaveStableIds } = require('../utils/studentProvisioning');
  const mongoose = require('mongoose');

  const rawId = new mongoose.Types.ObjectId('6b0e965904634ae2c895173d');
  const legacyHydrated = EventTeam.hydrate({
    _id: new mongoose.Types.ObjectId('6b0e965904634ae2c895173c'),
    teamId: 'HIET/CR/2027/010',
    teamName: 'RESEARCH RADIANCE',
    event: 'project-exhibition',
    teamSize: 2,
    college: 'HIET Ghaziabad',
    branch: 'CSE',
    year: '4th Year',
    leader: { name: 'Leader', email: 'l@hiet.org', mobile: '9651585712', whatsapp: '9651585712' },
    members: [{ _id: rawId, name: 'Anshu', email: 'ranianshuu2021@gmail.com', mobile: '9953928896' }]
  });

  // Hydrated legacy document without persisted memberId must NOT fabricate ephemeral random IDs
  assert.equal(legacyHydrated.members[0].memberId, '');

  // Pass mock save() + existing unsubmitted RSVPRecord to verify deterministic assignment & sync
  let saveCalled = false;
  legacyHydrated.save = async () => {
    saveCalled = true;
    return legacyHydrated;
  };
  const changed = await ensureTeamMembersHaveStableIds(legacyHydrated, {
    participantResponses: [
      {
        participantId: 'MBR-4B7996028E4C',
        participantRole: 'member',
        currentMemberSnapshot: { email: 'ranianshuu2021@gmail.com' }
      }
    ]
  });

  assert.equal(changed, true);
  assert.equal(saveCalled, true);
  assert.equal(legacyHydrated.members[0].memberId, 'MBR-4B7996028E4C');
});

test('Coordinator controller exports buildCoordinatorScopedQuery and locks queries strictly to authorized eventId', () => {
  const { buildCoordinatorScopedQuery } = require('../controllers/coordinatorController');
  assert.equal(typeof buildCoordinatorScopedQuery, 'function');
  const query = buildCoordinatorScopedQuery({ event: 'hack-attempt', search: 'ALPHA' }, 'code-puzzle');
  assert.ok(Array.isArray(query.$and));
  assert.equal(query.$and[0].event, 'code-puzzle');
});

test('Coordinator portal invite email builder renders direct credentials and events without password-reset prompts', () => {
  const html = generateCoordinatorPortalInviteEmailHtml({
    coordinator: {
      name: 'Sample Coordinator',
      email: 'coord@example.com',
      mobile: '9876543210',
      mustChangePassword: false,
      eventIds: ['dance-competition', 'cultural-events']
    },
    initialPassword: 'Sample@9876',
    assignedEvents: [
      { id: 'dance-competition', name: 'Dance Competition (Solo)', category: 'Cultural', teamSizeRule: 'Solo (1 Member)' },
      { id: 'cultural-events', name: 'Cultural Event (Group Dance)', category: 'Cultural', teamSizeRule: '1 – 4 Members' }
    ]
  });
  assert.ok(html.includes('/coordinator/login'));
  assert.ok(html.includes('coord@example.com'));
  assert.ok(html.includes('Sample@9876'));
  assert.ok(html.includes('Dashboard Password'));
  assert.ok(html.includes('Dance Competition (Solo)'));
  assert.ok(html.includes('Cultural Event (Group Dance)'));
  assert.equal(html.includes('Mandatory First-Login Security Step'), false);
  assert.equal(html.includes('Initial Password'), false);
});

