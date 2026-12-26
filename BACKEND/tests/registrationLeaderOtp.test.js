const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-super-secret-key-crossroads-2027-unit-suite';

const RegistrationOtp = require('../models/RegistrationOtp');
const { generateRegistrationLeaderOtpEmailHtml } = require('../utils/mailer');

test('RegistrationOtp generates 6-char uppercase alphanumeric OTP containing both letters and digits', () => {
  for (let i = 0; i < 25; i += 1) {
    const otp = RegistrationOtp.generateAlphanumericOtp(6);
    assert.equal(otp.length, 6);
    assert.match(otp, /^[A-Z0-9]{6}$/);
    assert.match(otp, /[A-Z]/);
    assert.match(otp, /[0-9]/);
  }
});

test('RegistrationOtp hashes and verifies OTP case-insensitively in constant time', () => {
  const otp = 'A7K9P2';
  const digest = RegistrationOtp.hashOtp(otp);
  assert.notEqual(digest, otp);
  assert.equal(RegistrationOtp.verifyOtpHash('A7K9P2', digest), true);
  assert.equal(RegistrationOtp.verifyOtpHash('a7k9p2', digest), true);
  assert.equal(RegistrationOtp.verifyOtpHash('A7K9P3', digest), false);
});

test('RegistrationOtp signed verification token binds strictly to verified leader email', () => {
  const token = RegistrationOtp.signVerificationToken('Leader@College.EDU');
  assert.equal(RegistrationOtp.verifyVerificationToken(token, 'leader@college.edu'), true);
  assert.equal(RegistrationOtp.verifyVerificationToken(token, 'other@college.edu'), false);
  assert.equal(RegistrationOtp.verifyVerificationToken(`${token}x`, 'leader@college.edu'), false);
  assert.equal(RegistrationOtp.verifyVerificationToken('', 'leader@college.edu'), false);
});

test('Registration leader OTP email template renders alphanumeric code and Step 1 notice', () => {
  const html = generateRegistrationLeaderOtpEmailHtml({
    leaderName: 'Aman Gupta',
    email: 'aman@hiet.org',
    otp: 'K7M2P9',
    expiresMinutes: 10
  });
  assert.ok(html.includes('K7M2P9'));
  assert.ok(html.includes('REGISTRATION EMAIL VERIFICATION'));
  assert.ok(html.includes('Step 1'));
  assert.ok(html.includes('Verification Summary'));
  assert.ok(html.includes('#f2e8d9'));
  assert.ok(html.includes('#c88c32'));
});

test('Public event router mounts /send-leader-otp and /verify-leader-otp routes', () => {
  const eventRouter = require('../routes/event');
  const routes = eventRouter.stack
    .filter((l) => l.route)
    .map((l) => ({
      path: l.route.path,
      methods: Object.keys(l.route.methods).map((m) => m.toUpperCase())
    }));

  assert.ok(routes.some((r) => r.path === '/send-leader-otp' && r.methods.includes('POST')));
  assert.ok(routes.some((r) => r.path === '/verify-leader-otp' && r.methods.includes('POST')));
});
