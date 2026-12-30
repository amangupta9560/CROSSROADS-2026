const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const EventTeam = require('../models/EventTeam');
const StudentAccount = require('../models/StudentAccount');
const RSVPRecord = require('../models/RSVPRecord');
const Announcement = require('../models/Announcement');
const TeamModificationLog = require('../models/TeamModificationLog');
const SiteSetting = require('../models/SiteSetting');
const { authorizeStudentRegistration } = require('../middleware/studentAuth');
const { validateSquadUniquenessAndCaps } = require('./eventRegisterController');
const {
  EVENT_SIZE_LIMITS,
  FRONTEND_URL,
  IDENTITY,
  getEventDisplay,
  formatIstDisplay,
  generateStudentOtpEmailHtml,
  generateStudentPasswordResetEmailHtml,
  generateStudentPasswordChangedEmailHtml
} = require('../utils/mailer');
const { EVENT_CATALOG } = require('../utils/eventCatalog');
const { enqueueEmail, processSingleEmailLog, triggerBackgroundQueueDrain } = require('../utils/emailWorker');
const {
  ensureTeamMembersHaveStableIds,
  ensureStudentAccountForTeam,
  ensureRsvpRecordForTeam,
  syncAuthorizedRegistrationsForEmail
} = require('../utils/studentProvisioning');
const {
  isSoloEvent,
  resolveRsvpDeadlines,
  syncRsvpRosterWithTeam,
  computeStudentDisplayRsvpStatus,
  validateParticipantFields
} = require('../utils/rsvpDomain');
const {
  uploadProfilePhotoToCloudinary,
  deleteCloudinaryAsset,
  validateImageMagicBytes
} = require('../utils/cloudinaryUpload');
const {
  PROJECT_EXHIBITION_EVENT,
  resolveProjectDetailsDeadline,
  canEditProjectDetails,
  validateProjectDetailsPayload
} = require('../utils/projectDetails');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const OTP_EXPIRY_MINUTES = 10;
const RESET_EXPIRY_MINUTES = 15;
const OTP_COOLDOWN_MS = 45 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findMemberIndexById = (members = [], targetId = '') => {
  const cleanId = String(targetId || '').trim();
  if (!cleanId) return -1;
  return members.findIndex((m) => {
    if (!m) return false;
    if (m.memberId && String(m.memberId).trim() === cleanId) return true;
    if (m._id && m._id.toString() === cleanId) return true;
    if (m._id && `MBR-${m._id.toString().slice(-12).toUpperCase()}` === cleanId.toUpperCase()) {
      return true;
    }
    return false;
  });
};

const dispatchMailWithUrgentTimeout = async (payload) => {
  const queued = await enqueueEmail(payload, { sendImmediately: false, isManual: true });
  if (queued?.log) {
    await Promise.race([
      processSingleEmailLog(queued.log),
      new Promise((resolve) => setTimeout(resolve, 2500))
    ]);
    triggerBackgroundQueueDrain();
  }
  return queued;
};

const signStudentToken = (account, scopeOverride = null) => {
  const scope = scopeOverride || (account.mustChangePassword ? 'password_change_only' : 'full');
  return jwt.sign(
    {
      id: account._id.toString(),
      role: 'student_leader',
      email: account.email,
      tokenVersion: account.tokenVersion || 0,
      scope
    },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: scope === 'password_change_only' ? '45m' : '12h' }
  );
};

const buildSafeStudentPayload = (account) => ({
  id: account._id?.toString?.() || account.id,
  email: account.email,
  mustChangePassword: Boolean(account.mustChangePassword),
  emailVerifiedAt: account.emailVerifiedAt || null,
  passwordChangedAt: account.passwordChangedAt || null,
  accountStatus: account.accountStatus || 'active',
  authorizedRegistrationIds: (account.authorizedRegistrationIds || []).map((id) => id.toString())
});

const fetchAuthorizedRegistrationsSummary = async (account, settings) => {
  const teams = await EventTeam.find({
    _id: { $in: account.authorizedRegistrationIds || [] },
    'leader.email': account.email
  })
    .sort({ appliedAt: -1 })
    .lean();

  const teamIds = teams.map((t) => t._id);
  const rsvpRecords = await RSVPRecord.find({ registrationId: { $in: teamIds } }).lean();
  const rsvpMap = new Map(rsvpRecords.map((r) => [r.registrationId.toString(), r]));
  const deadlines = resolveRsvpDeadlines(settings);

  return teams.map((t) => {
    const rsvp = rsvpMap.get(t._id.toString()) || null;
    const displayRsvp = computeStudentDisplayRsvpStatus({ rsvpRecord: rsvp, settings });
    const solo = isSoloEvent(t.event);
    const hasSubmittedInitial = Boolean(rsvp?.initialSubmittedAt);
    const canModifyMembers = !solo && !hasSubmittedInitial && !deadlines.isTeamModDeadlinePassed;
    const isProjectExhibition = t.event === PROJECT_EXHIBITION_EVENT;
    const projectEditAllowed = isProjectExhibition && canEditProjectDetails(settings);
    const projectDetailsDeadline = resolveProjectDetailsDeadline(settings);

    return {
      _id: t._id.toString(),
      teamId: t.teamId,
      teamName: t.teamName,
      event: t.event,
      eventName: getEventDisplay(t.event),
      isSolo: solo,
      isProjectExhibition,
      projectDetails: t.projectDetails || null,
      canEditProjectDetails: projectEditAllowed && (t.status || 'pending') !== 'rejected',
      projectDetailsDeadline,
      teamSize: t.teamSize,
      leader: t.leader,
      college: t.college,
      course: t.course || '',
      branch: t.branch,
      year: t.year,
      membersCount: Array.isArray(t.members) ? t.members.length : 0,
      status: t.status || 'pending',
      appliedAt: t.appliedAt,
      canModifyMembers,
      rsvpStatus: displayRsvp,
      rsvpSummary: rsvp
        ? {
            currentRound: rsvp.currentRound,
            status: rsvp.status,
            eligibilityStatus: rsvp.eligibilityStatus,
            adminReviewReasons: rsvp.adminReviewReasons || [],
            confirmedParticipantCount: rsvp.confirmedParticipantCount,
            notAttendingCount: rsvp.notAttendingCount,
            replacementCount: rsvp.replacementCount,
            initialSubmittedAt: rsvp.initialSubmittedAt,
            submittedAt: rsvp.submittedAt
          }
        : null
    };
  });
};

// POST /api/student/login (Method 1: Registered Leader Email + Password)
const studentLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ msg: 'Server authentication configuration missing' });
    }

    const inputEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!inputEmail || typeof password !== 'string' || !password) {
      return res.status(400).json({ msg: 'Registered leader email and password are required' });
    }

    let account = await StudentAccount.findOne({ email: inputEmail }).select('+passwordHash +otpLastSentAt');

    // Lazy backfill for legacy EventTeam registrations created before StudentAccount launch
    if (!account) {
      const synced = await syncAuthorizedRegistrationsForEmail(inputEmail);
      if (synced?.account) {
        account = await StudentAccount.findOne({ email: inputEmail }).select('+passwordHash +otpLastSentAt');
      }
    }

    if (account && account.accountStatus !== 'active') {
      return res.status(403).json({
        msg: 'Your Student Dashboard access has been suspended. Please contact Technical Support.'
      });
    }

    if (account?.accountLockedUntil && account.accountLockedUntil > new Date()) {
      const waitMins = Math.max(1, Math.ceil((account.accountLockedUntil.getTime() - Date.now()) / 60000));
      return res.status(423).json({
        msg: `Account temporarily locked due to repeated failed attempts. Retry after ${waitMins} minute(s).`
      });
    }

    if (!account || !account.verifyPassword(password)) {
      if (account) {
        account.failedLoginAttempts = (account.failedLoginAttempts || 0) + 1;
        if (account.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
          account.accountLockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
        }
        await account.save();
      }
      return res.status(401).json({ msg: 'Invalid team leader email or password' });
    }

    // Require explicit email ownership OTP verification whenever signing in with unverified temporary default password
    const isUsingDefaultPassword = password === StudentAccount.DEFAULT_TEMP_PASSWORD;
    if (!account.emailVerifiedAt && (account.mustChangePassword || isUsingDefaultPassword)) {
      const now = new Date();
      if (account.otpLastSentAt && now.getTime() - new Date(account.otpLastSentAt).getTime() < OTP_COOLDOWN_MS) {
        const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now.getTime() - new Date(account.otpLastSentAt).getTime())) / 1000);
        return res.status(429).json({
          requiresOtpVerification: true,
          purpose: 'verify_default_password',
          email: account.email,
          msg: `Verification OTP already sent. Please check your inbox or wait ${waitSec}s to resend.`
        });
      }

      const otp = String(crypto.randomInt(100000, 1000000));
      const firstTeam = await EventTeam.findOne({ 'leader.email': account.email })
        .sort({ appliedAt: -1 })
        .select('teamId leader.name event')
        .lean();

      account.otpHash = StudentAccount.hashSecretToken(otp);
      account.otpPurpose = 'verify_default_password';
      account.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
      account.otpAttempts = 0;
      account.otpTeamIdContext = firstTeam?.teamId || '';
      account.otpLastSentAt = now;
      account.failedLoginAttempts = 0;
      account.accountLockedUntil = null;
      await account.save();

      await dispatchMailWithUrgentTimeout({
        category: 'student_otp',
        to: [account.email],
        subject: `CROSSROADS 2k27 Student Verification OTP (${otp})`,
        html: generateStudentOtpEmailHtml({
          leaderName: firstTeam?.leader?.name || 'Team Leader',
          teamId: firstTeam?.teamId || '',
          email: account.email,
          otp,
          purposeLabel: 'Email Ownership Verification (First-Time Default Password Login)',
          expiresMinutes: OTP_EXPIRY_MINUTES
        }),
        teamId: firstTeam?.teamId || '',
        event: firstTeam?.event || ''
      });

      return res.json({
        requiresOtpVerification: true,
        purpose: 'verify_default_password',
        email: account.email,
        msg: 'Temporary default password verified. A 6-digit OTP has been sent to your registered email to confirm email ownership.'
      });
    }

    await syncAuthorizedRegistrationsForEmail(account.email);
    account = await StudentAccount.findById(account._id);
    account.failedLoginAttempts = 0;
    account.accountLockedUntil = null;
    account.lastLoginAt = new Date();
    await account.save();

    const settings = await SiteSetting.getSettings();
    const token = signStudentToken(account);
    const registrations = await fetchAuthorizedRegistrationsSummary(account, settings);

    return res.json({
      token,
      mustChangePassword: Boolean(account.mustChangePassword),
      student: buildSafeStudentPayload(account),
      registrations
    });
  } catch (err) {
    console.error('[Student Login Error]', err);
    return res.status(500).json({ msg: 'Unable to sign in right now. Please retry shortly.' });
  }
};

// POST /api/student/login/team-id (Method 2: Team ID + Leader Email -> Email OTP)
const initiateTeamIdOtpLogin = async (req, res) => {
  try {
    const { teamId, email } = req.body || {};
    const cleanTeamId = typeof teamId === 'string' ? teamId.trim() : '';
    const inputEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!cleanTeamId || !inputEmail) {
      return res.status(400).json({ msg: 'Both Team ID and registered Team Leader Email are required' });
    }

    const team = await EventTeam.findOne({
      teamId: new RegExp(`^${escapeRegex(cleanTeamId)}$`, 'i'),
      'leader.email': inputEmail
    });

    if (!team) {
      return res.status(401).json({
        msg: 'No registration matched this Team ID and Team Leader Email combination.'
      });
    }

    await ensureTeamMembersHaveStableIds(team);
    const { account: provisioned } = await ensureStudentAccountForTeam(team);
    const account = await StudentAccount.findById(provisioned._id).select('+otpLastSentAt');

    if (account.accountStatus !== 'active') {
      return res.status(403).json({
        msg: 'This Student Dashboard account is suspended. Please contact Support.'
      });
    }

    if (account.accountLockedUntil && account.accountLockedUntil > new Date()) {
      const waitMins = Math.max(1, Math.ceil((account.accountLockedUntil.getTime() - Date.now()) / 60000));
      return res.status(423).json({
        msg: `Account temporarily locked due to failed attempts. Retry after ${waitMins} minute(s).`
      });
    }

    const now = new Date();
    if (account.otpLastSentAt && now.getTime() - new Date(account.otpLastSentAt).getTime() < OTP_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now.getTime() - new Date(account.otpLastSentAt).getTime())) / 1000);
      return res.status(429).json({
        msg: `Please wait ${waitSec} seconds before requesting another OTP.`
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    account.otpHash = StudentAccount.hashSecretToken(otp);
    account.otpPurpose = 'login_team_id';
    account.otpExpiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    account.otpAttempts = 0;
    account.otpTeamIdContext = team.teamId;
    account.otpLastSentAt = now;
    await account.save();

    await dispatchMailWithUrgentTimeout({
      category: 'student_otp',
      to: [account.email],
      subject: `CROSSROADS 2k27 Login OTP for ${team.teamId}`,
      html: generateStudentOtpEmailHtml({
        leaderName: team.leader?.name || 'Team Leader',
        teamId: team.teamId,
        email: account.email,
        otp,
        purposeLabel: 'Team ID + Email Login Verification',
        expiresMinutes: OTP_EXPIRY_MINUTES
      }),
      teamId: team.teamId,
      teamRef: team._id,
      event: team.event
    });

    return res.json({
      requiresOtpVerification: true,
      purpose: 'login_team_id',
      email: account.email,
      teamId: team.teamId,
      msg: `A 6-digit verification OTP has been dispatched to ${account.email}.`
    });
  } catch (err) {
    console.error('[Team ID OTP Login Error]', err);
    return res.status(500).json({ msg: 'Failed to send login OTP right now' });
  }
};

// POST /api/student/verify-otp
const verifyStudentOtp = async (req, res) => {
  try {
    const { email, otp, purpose = '' } = req.body || {};
    const inputEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanOtp = String(otp || '').trim();

    if (!inputEmail || !/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({ msg: 'Registered email and a valid 6-digit OTP are required' });
    }

    const account = await StudentAccount.findOne({ email: inputEmail }).select(
      '+otpHash +otpPurpose +otpExpiresAt +otpAttempts +otpTeamIdContext'
    );

    if (!account) {
      return res.status(401).json({ msg: 'Invalid or expired OTP' });
    }

    if (account.accountStatus !== 'active') {
      return res.status(403).json({ msg: 'Student account is inactive' });
    }

    if (account.accountLockedUntil && account.accountLockedUntil > new Date()) {
      const waitMins = Math.max(1, Math.ceil((account.accountLockedUntil.getTime() - Date.now()) / 60000));
      return res.status(423).json({ msg: `Account temporarily locked. Try again in ${waitMins} minute(s).` });
    }

    if (!account.otpHash || !account.otpExpiresAt || account.otpExpiresAt < new Date()) {
      account.otpHash = '';
      account.otpPurpose = '';
      account.otpExpiresAt = null;
      await account.save();
      return res.status(401).json({ msg: 'OTP has expired or is invalid. Please request a new code.' });
    }

    if (purpose && account.otpPurpose && purpose !== account.otpPurpose) {
      return res.status(401).json({ msg: 'OTP verification purpose mismatch. Please request a new code.' });
    }

    if ((account.otpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      account.otpHash = '';
      account.otpPurpose = '';
      account.otpExpiresAt = null;
      await account.save();
      return res.status(429).json({ msg: 'Maximum OTP verification attempts exceeded. Please request a fresh code.' });
    }

    const validOtp = StudentAccount.verifySecretToken(cleanOtp, account.otpHash);
    if (!validOtp) {
      account.otpAttempts = (account.otpAttempts || 0) + 1;
      if (account.otpAttempts >= MAX_OTP_ATTEMPTS) {
        account.otpHash = '';
        account.otpPurpose = '';
        account.otpExpiresAt = null;
      }
      await account.save();
      return res.status(401).json({
        msg: 'Incorrect OTP code. Please verify and try again.',
        remainingAttempts: Math.max(0, MAX_OTP_ATTEMPTS - account.otpAttempts)
      });
    }

    const preferredTeamId = account.otpTeamIdContext || '';

    account.emailVerifiedAt = account.emailVerifiedAt || new Date();
    account.otpHash = '';
    account.otpPurpose = '';
    account.otpExpiresAt = null;
    account.otpAttempts = 0;
    account.otpTeamIdContext = '';
    account.failedLoginAttempts = 0;
    account.accountLockedUntil = null;
    account.lastLoginAt = new Date();
    await account.save();

    await syncAuthorizedRegistrationsForEmail(account.email);
    const refreshedAccount = await StudentAccount.findById(account._id);
    const settings = await SiteSetting.getSettings();
    const token = signStudentToken(refreshedAccount);
    const registrations = await fetchAuthorizedRegistrationsSummary(refreshedAccount, settings);

    return res.json({
      token,
      mustChangePassword: Boolean(refreshedAccount.mustChangePassword),
      activeTeamId: preferredTeamId,
      student: buildSafeStudentPayload(refreshedAccount),
      registrations,
      msg: 'Email verified successfully'
    });
  } catch (err) {
    console.error('[Student Verify OTP Error]', err);
    return res.status(500).json({ msg: 'OTP verification failed. Please try again.' });
  }
};

// POST /api/student/change-password
const changeStudentPassword = async (req, res) => {
  try {
    const { currentPassword = '', newPassword = '', confirmPassword = '' } = req.body || {};

    const account = await StudentAccount.findOne({
      _id: req.student.id,
      accountStatus: 'active'
    }).select('+passwordHash');

    if (!account) {
      return res.status(404).json({ msg: 'Student account not found' });
    }

    // Require currentPassword check for voluntary changes after initial onboarding
    if (!account.mustChangePassword) {
      if (typeof currentPassword !== 'string' || !currentPassword) {
        return res.status(400).json({ msg: 'Current password is required' });
      }
      if (!account.verifyPassword(currentPassword)) {
        return res.status(401).json({ msg: 'Current password is incorrect' });
      }
    }

    if (typeof confirmPassword === 'string' && confirmPassword && newPassword !== confirmPassword) {
      return res.status(400).json({ msg: 'New password and confirmation do not match' });
    }

    const policy = StudentAccount.validatePasswordStrength(newPassword);
    if (!policy.valid) {
      return res.status(400).json({ msg: policy.error, rules: policy.rules });
    }

    if (account.verifyPassword(newPassword)) {
      return res.status(400).json({ msg: 'New password must differ from your existing password' });
    }

    account.passwordHash = StudentAccount.hashPassword(newPassword);
    account.mustChangePassword = false;
    account.emailVerifiedAt = account.emailVerifiedAt || new Date();
    account.passwordChangedAt = new Date();
    account.tokenVersion = (account.tokenVersion || 0) + 1;
    account.failedLoginAttempts = 0;
    account.accountLockedUntil = null;
    await account.save();

    const freshToken = signStudentToken(account, 'full');
    const settings = await SiteSetting.getSettings();
    const registrations = await fetchAuthorizedRegistrationsSummary(account, settings);

    dispatchMailWithUrgentTimeout({
      category: 'student_password_changed',
      to: [account.email],
      subject: 'CROSSROADS 2k27 — Student Dashboard Password Updated',
      html: generateStudentPasswordChangedEmailHtml({
        email: account.email,
        changedAtIst: formatIstDisplay(account.passwordChangedAt)
      })
    }).catch(() => {});

    return res.json({
      success: true,
      msg: 'Password updated successfully. Previous sessions have been signed out.',
      token: freshToken,
      mustChangePassword: false,
      student: buildSafeStudentPayload(account),
      registrations
    });
  } catch (err) {
    console.error('[Student Change Password Error]', err);
    return res.status(500).json({ msg: 'Failed to update password' });
  }
};

// POST /api/student/forgot-password
const forgotStudentPassword = async (req, res) => {
  try {
    const { email } = req.body || {};
    const inputEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!inputEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputEmail)) {
      return res.status(400).json({ msg: 'Please enter a valid registered email address' });
    }

    const genericOkMsg =
      'If an active Team Leader account exists for this email address, password reset instructions have been sent.';

    let account = await StudentAccount.findOne({ email: inputEmail }).select('+otpLastSentAt');
    if (!account) {
      const synced = await syncAuthorizedRegistrationsForEmail(inputEmail);
      if (synced?.account) {
        account = await StudentAccount.findOne({ email: inputEmail }).select('+otpLastSentAt');
      }
    }

    if (!account || account.accountStatus !== 'active') {
      return res.json({ success: true, msg: genericOkMsg });
    }

    const now = new Date();
    if (account.otpLastSentAt && now.getTime() - new Date(account.otpLastSentAt).getTime() < OTP_COOLDOWN_MS) {
      return res.json({ success: true, msg: genericOkMsg });
    }

    const rawResetToken = crypto.randomBytes(32).toString('hex');
    const otp = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + RESET_EXPIRY_MINUTES * 60 * 1000);

    account.resetTokenHash = StudentAccount.hashSecretToken(rawResetToken);
    account.resetTokenExpiresAt = expiresAt;
    account.otpHash = StudentAccount.hashSecretToken(otp);
    account.otpPurpose = 'password_reset';
    account.otpExpiresAt = expiresAt;
    account.otpAttempts = 0;
    account.otpLastSentAt = now;
    await account.save();

    const resetUrl = `${FRONTEND_URL}/student/reset-password?email=${encodeURIComponent(account.email)}&token=${rawResetToken}`;

    await dispatchMailWithUrgentTimeout({
      category: 'student_password_reset',
      to: [account.email],
      subject: 'CROSSROADS 2k27 — Student Password Reset Request',
      html: generateStudentPasswordResetEmailHtml({
        email: account.email,
        resetUrl,
        otp,
        expiresMinutes: RESET_EXPIRY_MINUTES
      })
    });

    return res.json({ success: true, msg: genericOkMsg });
  } catch (err) {
    console.error('[Student Forgot Password Error]', err);
    return res.status(500).json({ msg: 'Unable to initiate password reset right now' });
  }
};

// POST /api/student/reset-password
const resetStudentPassword = async (req, res) => {
  try {
    const { email = '', token = '', otp = '', newPassword = '', confirmPassword = '' } = req.body || {};
    const inputEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!inputEmail || (!token && !otp)) {
      return res.status(400).json({ msg: 'Registered email and a valid reset token or OTP are required' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ msg: 'Passwords do not match' });
    }

    const policy = StudentAccount.validatePasswordStrength(newPassword);
    if (!policy.valid) {
      return res.status(400).json({ msg: policy.error, rules: policy.rules });
    }

    const account = await StudentAccount.findOne({ email: inputEmail }).select(
      '+passwordHash +resetTokenHash +resetTokenExpiresAt +otpHash +otpPurpose +otpExpiresAt +otpAttempts'
    );

    if (!account || account.accountStatus !== 'active') {
      return res.status(400).json({ msg: 'Invalid or expired password reset request' });
    }

    const now = new Date();
    let authorized = false;

    if (typeof token === 'string' && token.trim()) {
      if (account.resetTokenHash && account.resetTokenExpiresAt && account.resetTokenExpiresAt > now) {
        authorized = StudentAccount.verifySecretToken(token.trim(), account.resetTokenHash);
      }
    } else if (typeof otp === 'string' && /^\d{6}$/.test(otp.trim())) {
      if (
        account.otpHash &&
        account.otpPurpose === 'password_reset' &&
        account.otpExpiresAt &&
        account.otpExpiresAt > now &&
        (account.otpAttempts || 0) < MAX_OTP_ATTEMPTS
      ) {
        authorized = StudentAccount.verifySecretToken(otp.trim(), account.otpHash);
        if (!authorized) {
          account.otpAttempts = (account.otpAttempts || 0) + 1;
          if (account.otpAttempts >= MAX_OTP_ATTEMPTS) {
            account.otpHash = '';
            account.otpExpiresAt = null;
          }
          await account.save();
        }
      }
    }

    if (!authorized) {
      return res.status(401).json({ msg: 'Reset token or OTP is invalid or has expired. Please request a new reset link.' });
    }

    account.passwordHash = StudentAccount.hashPassword(newPassword);
    account.mustChangePassword = false;
    account.emailVerifiedAt = account.emailVerifiedAt || now;
    account.passwordChangedAt = now;
    account.tokenVersion = (account.tokenVersion || 0) + 1;
    account.failedLoginAttempts = 0;
    account.accountLockedUntil = null;
    account.resetTokenHash = '';
    account.resetTokenExpiresAt = null;
    account.otpHash = '';
    account.otpPurpose = '';
    account.otpExpiresAt = null;
    account.otpAttempts = 0;
    await account.save();

    dispatchMailWithUrgentTimeout({
      category: 'student_password_changed',
      to: [account.email],
      subject: 'CROSSROADS 2k27 — Student Dashboard Password Reset Confirmed',
      html: generateStudentPasswordChangedEmailHtml({
        email: account.email,
        changedAtIst: formatIstDisplay(account.passwordChangedAt)
      })
    }).catch(() => {});

    return res.json({
      success: true,
      msg: 'Password reset successfully! Please sign in with your new password.'
    });
  } catch (err) {
    console.error('[Student Reset Password Error]', err);
    return res.status(500).json({ msg: 'Failed to reset password' });
  }
};

// POST /api/student/logout
const studentLogout = async (req, res) => {
  try {
    if (req.student?.id) {
      await StudentAccount.updateOne({ _id: req.student.id }, { $inc: { tokenVersion: 1 } });
    }
    return res.json({ success: true, msg: 'Logged out safely and invalidated active session.' });
  } catch (err) {
    console.error('[Student Logout Error]', err);
    return res.status(500).json({ msg: 'Logout error' });
  }
};

// GET /api/student/me
const getStudentProfile = async (req, res) => {
  try {
    const account = await StudentAccount.findById(req.student.id).lean();
    if (!account) return res.status(404).json({ msg: 'Student account not found' });
    const settings = await SiteSetting.getSettings();
    const registrations = await fetchAuthorizedRegistrationsSummary(account, settings);
    return res.json({
      student: buildSafeStudentPayload(account),
      registrations
    });
  } catch (err) {
    console.error('[Student Profile Error]', err);
    return res.status(500).json({ msg: 'Failed to load profile' });
  }
};

// GET /api/student/dashboard
const getStudentDashboard = async (req, res) => {
  try {
    const account = await StudentAccount.findById(req.student.id).lean();
    if (!account) return res.status(404).json({ msg: 'Student account not found' });

    const settings = await SiteSetting.getSettings();
    const deadlines = resolveRsvpDeadlines(settings);
    const registrations = await fetchAuthorizedRegistrationsSummary(account, settings);
    const projectDetailsDeadline = resolveProjectDetailsDeadline(settings);
    const isProjectDetailsDeadlinePassed = !canEditProjectDetails(settings);
    const regIds = registrations.map((r) => r._id);
    const eventSlugs = [...new Set(registrations.map((r) => r.event).filter(Boolean))];

    const announcementsCount = await Announcement.countDocuments({
      status: 'published',
      $or: [
        { targetType: 'global' },
        { targetType: 'event', eventIds: { $in: eventSlugs } },
        { targetType: 'team', registrationIds: { $in: regIds } }
      ]
    });

    const socialLinks = {
      websiteUrl: settings?.socialLinks?.websiteUrl || IDENTITY.websiteUrl,
      instagramUrl: settings?.socialLinks?.instagramUrl || IDENTITY.instagramUrl,
      linkedinUrl: settings?.socialLinks?.linkedinUrl || IDENTITY.linkedinUrl,
      whatsappGroupUrl: settings?.socialLinks?.whatsappGroupUrl || IDENTITY.whatsappGroupUrl,
      officialEmail: settings?.socialLinks?.officialEmail || IDENTITY.email,
      helplinePhone: settings?.socialLinks?.helplinePhone || IDENTITY.whatsappDisplay
    };

    return res.json({
      student: buildSafeStudentPayload(account),
      registrations,
      deadlines: {
        campaignStart: deadlines.campaignStart,
        campaignEnd: deadlines.campaignEnd,
        submissionDeadline: deadlines.submissionDeadline,
        teamModificationDeadline: deadlines.teamModificationDeadline,
        projectDetailsDeadline,
        isCampaignWindowActive: deadlines.isCampaignWindowActive,
        isSubmissionWindowActive: deadlines.isSubmissionWindowActive,
        isTeamModDeadlinePassed: deadlines.isTeamModDeadlinePassed,
        isProjectDetailsDeadlinePassed
      },
      announcementsCount,
      socialLinks,
      certificateNotice:
        'Participation and achievement certificates will be available after the successful completion of CROSSROADS 2k27.'
    });
  } catch (err) {
    console.error('[Student Dashboard Error]', err);
    return res.status(500).json({ msg: 'Failed to load student dashboard' });
  }
};

// GET /api/student/registrations
const getStudentRegistrations = async (req, res) => {
  try {
    const account = await StudentAccount.findById(req.student.id).lean();
    if (!account) return res.status(404).json({ msg: 'Student account not found' });
    const settings = await SiteSetting.getSettings();
    const registrations = await fetchAuthorizedRegistrationsSummary(account, settings);
    return res.json({ registrations });
  } catch (err) {
    console.error('[Student Registrations Error]', err);
    return res.status(500).json({ msg: 'Failed to fetch registrations' });
  }
};

// GET /api/student/registrations/:id
const getStudentRegistrationDetails = async (req, res) => {
  try {
    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    await ensureTeamMembersHaveStableIds(team);
    const rsvpRecord = await ensureRsvpRecordForTeam(team, req.student.id);
    const settings = await SiteSetting.getSettings();
    const deadlines = resolveRsvpDeadlines(settings);
    const displayRsvp = computeStudentDisplayRsvpStatus({ rsvpRecord, settings });

    const [minSize, maxSize] = EVENT_SIZE_LIMITS[team.event] || [1, 4];
    const solo = isSoloEvent(team.event);
    const isProjectExhibition = team.event === PROJECT_EXHIBITION_EVENT;
    const projectDetailsDeadline = resolveProjectDetailsDeadline(settings);
    const projectEditWindowOpen = canEditProjectDetails(settings);
    const canModifyProjectDetails =
      isProjectExhibition && projectEditWindowOpen && (team.status || 'pending') !== 'rejected';
    const hasSubmittedInitial = Boolean(rsvpRecord?.initialSubmittedAt);
    const canModifyMembers = !solo && !hasSubmittedInitial && !deadlines.isTeamModDeadlinePassed;

    let lockReason = '';
    if (solo) {
      lockReason = 'Solo participation format does not allow additional team members.';
    } else if (hasSubmittedInitial) {
      lockReason =
        'Team member editing and removal are locked because your initial RSVP has already been submitted.';
    } else if (deadlines.isTeamModDeadlinePassed) {
      lockReason =
        'Team modification deadline has passed. Further changes require Administrative intervention.';
    }

    const modificationLogs = await TeamModificationLog.find({ registrationId: team._id })
      .sort({ modifiedAt: -1 })
      .limit(30)
      .select('participantId modificationType previousData updatedData modifiedBy modifiedByRole modificationReason modifiedAt')
      .lean();

    const eventCatalogMeta = EVENT_CATALOG[team.event] || {
      id: team.event,
      name: getEventDisplay(team.event),
      category: 'Annual Fest',
      timing: IDENTITY.festDates,
      venue: 'HIET Ghaziabad Campus'
    };

    const rawOverride = settings?.rsvpConfig?.eventInfoOverrides?.get
      ? settings.rsvpConfig.eventInfoOverrides.get(team.event)
      : settings?.rsvpConfig?.eventInfoOverrides?.[team.event];

    return res.json({
      registration: {
        _id: team._id.toString(),
        teamId: team.teamId,
        teamName: team.teamName,
        event: team.event,
        eventName: getEventDisplay(team.event),
        isSolo: solo,
        isProjectExhibition,
        projectDetails: team.projectDetails || null,
        canEditProjectDetails: canModifyProjectDetails,
        projectDetailsDeadline,
        isProjectDetailsDeadlinePassed: !projectEditWindowOpen,
        participationFormat: solo ? 'Solo / Individual' : `Team (${team.teamSize} Members)`,
        teamSize: team.teamSize,
        minSize,
        maxSize,
        status: team.status || 'pending',
        appliedAt: team.appliedAt,
        leader: team.leader,
        college: team.college,
        course: team.course || '',
        branch: team.branch,
        year: team.year,
        members: (team.members || []).map((m) => ({
          _id: m._id?.toString?.() || '',
          memberId: m.memberId || m._id?.toString?.() || '',
          name: m.name,
          email: m.email,
          mobile: m.mobile,
          college: m.college || team.college || '',
          course: m.course || team.course || '',
          year: m.year || team.year || '',
          photo: m.photo || ''
        })),
        canModifyMembers,
        lockReason,
        teamModificationDeadline: deadlines.teamModificationDeadline
      },
      rsvp: {
        ...rsvpRecord.toObject(),
        displayStatus: displayRsvp
      },
      eventInfo: {
        ...eventCatalogMeta,
        venue: rawOverride?.venue || eventCatalogMeta.venue,
        reportingTime: rawOverride?.reportingTime || '45 minutes before event start',
        rulesSummary: rawOverride?.rulesSummary || eventCatalogMeta.description,
        reportingInstructions:
          rawOverride?.reportingInstructions ||
          'Bring valid College ID Card and Team Registration ID to the reporting desk.',
        whatsappGroupUrl:
          rawOverride?.whatsappGroupUrl ||
          settings?.socialLinks?.whatsappGroupUrl ||
          IDENTITY.whatsappGroupUrl,
        coordinatorContact: rawOverride?.coordinatorContactApproved
          ? {
              name: rawOverride.coordinatorContactName || '',
              phone: rawOverride.coordinatorContactPhone || '',
              email: rawOverride.coordinatorContactEmail || ''
            }
          : null
      },
      modificationLogs
    });
  } catch (err) {
    console.error('[Student Registration Details Error]', err);
    return res.status(500).json({ msg: 'Failed to retrieve registration details' });
  }
};

// GET /api/student/registrations/:id/members
const getStudentTeamMembers = async (req, res) => {
  try {
    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    await ensureTeamMembersHaveStableIds(team);
    const rsvpRecord = await ensureRsvpRecordForTeam(team, req.student.id);
    const settings = await SiteSetting.getSettings();
    const deadlines = resolveRsvpDeadlines(settings);
    const [minSize, maxSize] = EVENT_SIZE_LIMITS[team.event] || [1, 4];
    const solo = isSoloEvent(team.event);
    const isProjectExhibition = team.event === PROJECT_EXHIBITION_EVENT;
    const projectDetailsDeadline = resolveProjectDetailsDeadline(settings);
    const projectEditWindowOpen = canEditProjectDetails(settings);
    const canModifyProjectDetails =
      isProjectExhibition && projectEditWindowOpen && (team.status || 'pending') !== 'rejected';
    const hasSubmittedInitial = Boolean(rsvpRecord?.initialSubmittedAt);
    const canModifyMembers = !solo && !hasSubmittedInitial && !deadlines.isTeamModDeadlinePassed;

    return res.json({
      registrationId: team._id.toString(),
      teamId: team.teamId,
      event: team.event,
      isSolo: solo,
      minSize,
      maxSize,
      currentSize: team.teamSize,
      canModifyMembers,
      teamModificationDeadline: deadlines.teamModificationDeadline,
      leader: team.leader,
      members: (team.members || []).map((m) => ({
        _id: m._id?.toString?.() || '',
        memberId: m.memberId || m._id?.toString?.() || '',
        name: m.name,
        email: m.email,
        mobile: m.mobile,
        college: m.college || team.college || '',
        course: m.course || team.course || '',
        year: m.year || team.year || '',
        photo: m.photo || ''
      }))
    });
  } catch (err) {
    console.error('[Student Get Members Error]', err);
    return res.status(500).json({ msg: 'Failed to load team members' });
  }
};

// PATCH /api/student/registrations/:id/members/:memberId
const updateStudentTeamMember = async (req, res) => {
  try {
    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    await ensureTeamMembersHaveStableIds(team);
    const rsvpRecord = await ensureRsvpRecordForTeam(team, req.student.id);
    const settings = await SiteSetting.getSettings();
    const deadlines = resolveRsvpDeadlines(settings);

    if (isSoloEvent(team.event)) {
      return res.status(400).json({ msg: 'Solo registrations do not have editable team members.' });
    }
    if (rsvpRecord?.initialSubmittedAt) {
      return res.status(403).json({
        msg: 'Team editing is disabled after initial RSVP submission. Contact Admin for exceptional corrections.'
      });
    }
    if (deadlines.isTeamModDeadlinePassed) {
      return res.status(403).json({
        msg: 'Team modification deadline has passed. Contact Admin for exceptional corrections.'
      });
    }

    const targetId = String(req.params.memberId || '').trim();
    if (!targetId || targetId.toUpperCase() === 'LEADER') {
      return res.status(403).json({ msg: 'Team leader profile cannot be modified from team member management.' });
    }

    const memberIndex = findMemberIndexById(team.members, targetId);
    if (memberIndex === -1) {
      return res.status(404).json({ msg: 'Team member record not found' });
    }

    const validation = validateParticipantFields(req.body || {}, { label: 'Team Member' });
    if (!validation.ok) {
      return res.status(400).json({ field: validation.field, msg: validation.message });
    }
    const cleaned = validation.cleaned;

    const updatedMembers = team.members.map((m, idx) =>
      idx === memberIndex
        ? {
            memberId: m.memberId,
            name: cleaned.name,
            email: cleaned.email,
            mobile: cleaned.mobile,
            college: cleaned.college,
            course: cleaned.course,
            year: cleaned.year
          }
        : {
            memberId: m.memberId,
            name: m.name,
            email: m.email,
            mobile: m.mobile,
            college: m.college || team.college,
            course: m.course || team.course,
            year: m.year || team.year
          }
    );

    const uniqueness = await validateSquadUniquenessAndCaps({
      teamName: '',
      leaderEmail: team.leader.email,
      leaderMobile: team.leader.mobile,
      leaderWhatsapp: team.leader.whatsapp,
      event: team.event,
      members: updatedMembers,
      excludeRegistrationId: team._id
    });

    if (!uniqueness.ok) {
      return res.status(409).json({ field: uniqueness.field, msg: uniqueness.message });
    }

    const previousSnapshot = {
      memberId: team.members[memberIndex].memberId,
      name: team.members[memberIndex].name,
      email: team.members[memberIndex].email,
      mobile: team.members[memberIndex].mobile,
      college: team.members[memberIndex].college || team.college || '',
      course: team.members[memberIndex].course || team.course || '',
      year: team.members[memberIndex].year || team.year || ''
    };

    team.members[memberIndex].name = cleaned.name;
    team.members[memberIndex].email = cleaned.email;
    team.members[memberIndex].mobile = cleaned.mobile;
    team.members[memberIndex].college = cleaned.college;
    team.members[memberIndex].course = cleaned.course;
    team.members[memberIndex].year = cleaned.year;
    await team.save();

    if (syncRsvpRosterWithTeam(rsvpRecord, team)) {
      await rsvpRecord.save();
    }

    await TeamModificationLog.create({
      registrationId: team._id,
      teamId: team.teamId,
      eventId: team.event,
      participantId: team.members[memberIndex].memberId,
      modificationType: 'member_edited',
      previousData: previousSnapshot,
      updatedData: {
        memberId: team.members[memberIndex].memberId,
        ...cleaned
      },
      modifiedBy: req.student.email,
      modifiedByRole: 'student_leader',
      modificationReason: 'Updated by Team Leader via Student Dashboard',
      modifiedAt: new Date()
    });

    return res.json({
      success: true,
      msg: 'Team member details updated cleanly.',
      member: team.members[memberIndex]
    });
  } catch (err) {
    console.error('[Student Update Member Error]', err);
    return res.status(500).json({ msg: 'Failed to update team member details' });
  }
};

// DELETE /api/student/registrations/:id/members/:memberId
const removeStudentTeamMember = async (req, res) => {
  try {
    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    await ensureTeamMembersHaveStableIds(team);
    const rsvpRecord = await ensureRsvpRecordForTeam(team, req.student.id);
    const settings = await SiteSetting.getSettings();
    const deadlines = resolveRsvpDeadlines(settings);

    if (isSoloEvent(team.event)) {
      return res.status(400).json({ msg: 'Solo event participants cannot be removed.' });
    }
    if (rsvpRecord?.initialSubmittedAt) {
      return res.status(403).json({
        msg: 'Member removal is locked after initial RSVP submission.'
      });
    }
    if (deadlines.isTeamModDeadlinePassed) {
      return res.status(403).json({
        msg: 'Team modification deadline has passed. Contact Admin for exceptional corrections.'
      });
    }

    const targetId = String(req.params.memberId || '').trim();
    if (!targetId || targetId.toUpperCase() === 'LEADER') {
      return res.status(403).json({ msg: 'Team leader cannot be removed.' });
    }

    const memberIndex = findMemberIndexById(team.members, targetId);
    if (memberIndex === -1) {
      return res.status(404).json({ msg: 'Team member not found' });
    }

    const [minSize] = EVENT_SIZE_LIMITS[team.event] || [1, 4];
    const resultingSize = 1 + (team.members.length - 1);
    if (resultingSize < minSize) {
      return res.status(400).json({
        msg: `Cannot remove member: ${getEventDisplay(team.event)} requires at least ${minSize} participant(s) per team.`
      });
    }

    const removedSnapshot = {
      memberId: team.members[memberIndex].memberId,
      name: team.members[memberIndex].name,
      email: team.members[memberIndex].email,
      mobile: team.members[memberIndex].mobile,
      college: team.members[memberIndex].college || team.college || '',
      course: team.members[memberIndex].course || team.course || '',
      year: team.members[memberIndex].year || team.year || ''
    };

    team.members.splice(memberIndex, 1);
    team.teamSize = 1 + team.members.length;
    await team.save();

    if (syncRsvpRosterWithTeam(rsvpRecord, team)) {
      await rsvpRecord.save();
    }

    await TeamModificationLog.create({
      registrationId: team._id,
      teamId: team.teamId,
      eventId: team.event,
      participantId: removedSnapshot.memberId,
      modificationType: 'member_removed',
      previousData: removedSnapshot,
      updatedData: null,
      modifiedBy: req.student.email,
      modifiedByRole: 'student_leader',
      modificationReason: 'Removed by Team Leader via Student Dashboard (permanent)',
      modifiedAt: new Date()
    });

    return res.json({
      success: true,
      msg: `${removedSnapshot.name} has been permanently removed from your team.`,
      teamSize: team.teamSize
    });
  } catch (err) {
    console.error('[Student Remove Member Error]', err);
    return res.status(500).json({ msg: 'Failed to remove team member' });
  }
};

// POST /api/student/leader/photo
const updateStudentLeaderPhoto = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer?.length) {
      return res.status(400).json({ msg: 'Please choose an image file to upload' });
    }

    const magic = validateImageMagicBytes(req.file.buffer);
    if (!magic.valid) {
      return res.status(400).json({
        msg: 'Invalid image file signature. Please upload a valid JPG, PNG, or WEBP photo.'
      });
    }

    const account = await StudentAccount.findById(req.student.id).lean();
    if (!account) {
      return res.status(404).json({ msg: 'Student account not found' });
    }

    const activeTeams = await EventTeam.find({
      _id: { $in: account.authorizedRegistrationIds || [] },
      'leader.email': account.email,
      status: { $ne: 'rejected' }
    })
      .select('_id leader.photo leader.photoPublicId')
      .lean();

    if (activeTeams.length === 0) {
      return res.status(403).json({
        msg: 'No active non-rejected registration found to update your profile photo.'
      });
    }

    const uploaded = await uploadProfilePhotoToCloudinary(req.file.buffer, { role: 'leader' });
    const oldPublicIds = [
      ...new Set(
        activeTeams
          .map((t) => String(t.leader?.photoPublicId || '').trim())
          .filter((pid) => pid && pid !== uploaded.publicId)
      )
    ];

    const teamIds = activeTeams.map((t) => t._id);
    await EventTeam.updateMany(
      { _id: { $in: teamIds } },
      {
        $set: {
          'leader.photo': uploaded.url,
          'leader.photoPublicId': uploaded.publicId
        }
      }
    );

    if (oldPublicIds.length > 0) {
      Promise.all(
        oldPublicIds.map(async (pid) => {
          const stillUsed = await EventTeam.exists({
            $or: [{ 'leader.photoPublicId': pid }, { 'members.photoPublicId': pid }]
          });
          if (!stillUsed) {
            await deleteCloudinaryAsset(pid).catch(() => {});
          }
        })
      ).catch(() => {});
    }

    return res.json({
      success: true,
      photo: uploaded.url,
      photoPublicId: uploaded.publicId,
      msg: 'Your profile photo has been updated.'
    });
  } catch (err) {
    console.error('[Student Leader Photo Update Error]', err);
    return res.status(500).json({ msg: 'Failed to update profile photo. Please try again.' });
  }
};

// POST /api/student/registrations/:id/members/:memberId/photo
const updateStudentMemberPhoto = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer?.length) {
      return res.status(400).json({ msg: 'Please choose an image file to upload' });
    }

    const magic = validateImageMagicBytes(req.file.buffer);
    if (!magic.valid) {
      return res.status(400).json({
        msg: 'Invalid image file signature. Please upload a valid JPG, PNG, or WEBP photo.'
      });
    }

    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    if (team.status === 'rejected') {
      return res.status(403).json({ msg: 'Rejected registrations cannot be modified.' });
    }
    if (isSoloEvent(team.event)) {
      return res.status(400).json({ msg: 'Solo event registrations do not have team members.' });
    }

    await ensureTeamMembersHaveStableIds(team);

    const targetId = String(req.params.memberId || '').trim();
    if (!targetId || targetId.toUpperCase() === 'LEADER') {
      return res.status(403).json({
        msg: 'Use the Team Leader photo updater to change your own profile photo.'
      });
    }

    const memberIndex = findMemberIndexById(team.members, targetId);
    if (memberIndex === -1) {
      return res.status(404).json({ msg: 'Team member record not found' });
    }

    const uploaded = await uploadProfilePhotoToCloudinary(req.file.buffer, { role: 'member' });
    const targetMember = team.members[memberIndex];
    const oldPublicId = String(targetMember.photoPublicId || '').trim();
    const oldPhotoUrl = String(targetMember.photo || '').trim();

    targetMember.photo = uploaded.url;
    targetMember.photoPublicId = uploaded.publicId;
    await team.save();

    if (oldPublicId && oldPublicId !== uploaded.publicId) {
      deleteCloudinaryAsset(oldPublicId).catch(() => {});
    }

    await TeamModificationLog.create({
      registrationId: team._id,
      teamId: team.teamId,
      eventId: team.event,
      participantId: targetMember.memberId,
      modificationType: 'member_edited',
      previousData: { photo: oldPhotoUrl },
      updatedData: { photo: uploaded.url },
      modifiedBy: req.student.email,
      modifiedByRole: 'student_leader',
      modificationReason: `Updated profile photo for ${targetMember.name} via Student Dashboard`,
      modifiedAt: new Date()
    }).catch(() => {});

    return res.json({
      success: true,
      photo: uploaded.url,
      photoPublicId: uploaded.publicId,
      member: {
        _id: targetMember._id?.toString?.() || '',
        memberId: targetMember.memberId,
        name: targetMember.name,
        email: targetMember.email,
        mobile: targetMember.mobile,
        college: targetMember.college || team.college || '',
        course: targetMember.course || team.course || '',
        year: targetMember.year || team.year || '',
        photo: targetMember.photo
      },
      msg: `Profile photo updated for ${targetMember.name}.`
    });
  } catch (err) {
    console.error('[Student Member Photo Update Error]', err);
    return res.status(500).json({ msg: 'Failed to update member profile photo. Please try again.' });
  }
};

// GET /api/student/announcements
const getStudentAnnouncements = async (req, res) => {
  try {
    const account = await StudentAccount.findById(req.student.id).lean();
    if (!account) return res.status(404).json({ msg: 'Student account not found' });

    const teams = await EventTeam.find({
      _id: { $in: account.authorizedRegistrationIds || [] },
      'leader.email': account.email
    })
      .select('_id teamId event')
      .lean();

    const regIds = teams.map((t) => t._id);
    const eventSlugs = [...new Set(teams.map((t) => t.event).filter(Boolean))];

    const announcements = await Announcement.find({
      status: 'published',
      $or: [
        { targetType: 'global' },
        { targetType: 'event', eventIds: { $in: eventSlugs } },
        { targetType: 'team', registrationIds: { $in: regIds } }
      ]
    })
      .sort({ publishedAt: -1 })
      .limit(100)
      .lean();

    const formatted = announcements.map((a) => ({
      ...a,
      eventNames: (a.eventIds || []).map((ev) => getEventDisplay(ev))
    }));

    return res.json({ announcements: formatted });
  } catch (err) {
    console.error('[Student Announcements Error]', err);
    return res.status(500).json({ msg: 'Failed to load announcements' });
  }
};

// GET /api/student/event-schedule
const getStudentEventSchedule = async (req, res) => {
  try {
    const account = await StudentAccount.findById(req.student.id).lean();
    if (!account) return res.status(404).json({ msg: 'Student account not found' });

    const settings = await SiteSetting.getSettings();
    const teams = await EventTeam.find({
      _id: { $in: account.authorizedRegistrationIds || [] },
      'leader.email': account.email
    })
      .select('_id teamId teamName event teamSize')
      .lean();

    const eventOverrides = settings?.rsvpConfig?.eventInfoOverrides || new Map();

    const registeredEvents = teams.map((team) => {
      const base = EVENT_CATALOG[team.event] || {
        id: team.event,
        name: getEventDisplay(team.event),
        category: 'Fest Event',
        teamSizeRule: `${team.teamSize} Member(s)`,
        timing: IDENTITY.festDates,
        venue: 'Campus Venue To Be Announced (HIET Ghaziabad)',
        description: ''
      };
      const override =
        typeof eventOverrides.get === 'function'
          ? eventOverrides.get(team.event)
          : eventOverrides[team.event];

      return {
        registrationId: team._id.toString(),
        teamId: team.teamId,
        teamName: team.teamName,
        eventId: team.event,
        name: base.name,
        category: base.category,
        teamSizeRule: base.teamSizeRule,
        eventDate: base.timing?.includes('Feb 26')
          ? '26 February 2027 (Day 1)'
          : base.timing?.includes('Feb 27')
            ? '27 February 2027 (Day 2)'
            : IDENTITY.festDates,
        reportingTime: override?.reportingTime || '45 mins prior to start',
        startTime: override?.startTime || base.timing || IDENTITY.festDates,
        endTime: override?.endTime || '',
        venue: override?.venue || base.venue,
        rules: override?.rulesSummary || base.description,
        reportingInstructions:
          override?.reportingInstructions ||
          'Bring valid physical College ID Card and Official Registration Team ID.',
        whatsappGroupUrl:
          override?.whatsappGroupUrl ||
          settings?.socialLinks?.whatsappGroupUrl ||
          IDENTITY.whatsappGroupUrl,
        coordinatorContact: override?.coordinatorContactApproved
          ? {
              name: override.coordinatorContactName || '',
              phone: override.coordinatorContactPhone || '',
              email: override.coordinatorContactEmail || ''
            }
          : null
      };
    });

    const socialLinks = {
      websiteUrl: settings?.socialLinks?.websiteUrl || IDENTITY.websiteUrl,
      instagramUrl: settings?.socialLinks?.instagramUrl || IDENTITY.instagramUrl,
      linkedinUrl: settings?.socialLinks?.linkedinUrl || IDENTITY.linkedinUrl,
      whatsappGroupUrl: settings?.socialLinks?.whatsappGroupUrl || IDENTITY.whatsappGroupUrl,
      officialEmail: settings?.socialLinks?.officialEmail || IDENTITY.email,
      helplinePhone: settings?.socialLinks?.helplinePhone || IDENTITY.whatsappDisplay
    };

    return res.json({
      registeredEvents,
      fullCatalog: Object.values(EVENT_CATALOG),
      socialLinks
    });
  } catch (err) {
    console.error('[Student Event Schedule Error]', err);
    return res.status(500).json({ msg: 'Failed to load event information & schedule' });
  }
};

// PATCH / PUT /api/student/registrations/:id/project
const updateStudentProjectDetails = async (req, res) => {
  try {
    const team = await authorizeStudentRegistration(req, res, req.params.id);
    if (!team) return;

    if (team.event !== PROJECT_EXHIBITION_EVENT) {
      return res.status(400).json({
        msg: 'Project details are only applicable for Project Exhibition registrations.'
      });
    }

    if ((team.status || 'pending') === 'rejected') {
      return res.status(403).json({
        msg: 'Project details cannot be updated for a rejected registration.'
      });
    }

    const settings = await SiteSetting.getSettings();
    if (!canEditProjectDetails(settings)) {
      return res.status(403).json({
        code: 'PROJECT_EDIT_DEADLINE_PASSED',
        msg: 'The project details submission/edit window closed before 20 Feb 2027. Contact Admin for corrections.'
      });
    }

    const validation = validateProjectDetailsPayload(req.body || {});
    if (!validation.ok) {
      return res.status(400).json({ field: validation.field, msg: validation.message });
    }

    const previousSnapshot = team.projectDetails
      ? {
          title: team.projectDetails.title || '',
          description: team.projectDetails.description || '',
          domain: team.projectDetails.domain || '',
          githubUrl: team.projectDetails.githubUrl || '',
          liveUrl: team.projectDetails.liveUrl || '',
          pptOrDemoUrl: team.projectDetails.pptOrDemoUrl || ''
        }
      : null;

    const now = new Date();
    team.projectDetails = {
      ...validation.cleaned,
      submittedAt: team.projectDetails?.submittedAt || now,
      updatedAt: now
    };
    await team.save();

    await TeamModificationLog.create({
      registrationId: team._id,
      teamId: team.teamId,
      eventId: team.event,
      participantId: 'LEADER',
      modificationType: 'project_details_updated',
      previousData: previousSnapshot,
      updatedData: validation.cleaned,
      modifiedBy: req.student.email,
      modifiedByRole: 'student_leader',
      modificationReason: previousSnapshot?.title
        ? 'Updated Project Exhibition details via Student Dashboard'
        : 'Submitted Project Exhibition details via Student Dashboard',
      modifiedAt: now
    }).catch(() => {});

    return res.json({
      success: true,
      msg: 'Project Exhibition details updated successfully!',
      projectDetails: team.projectDetails
    });
  } catch (err) {
    console.error('[Student Update Project Details Error]', err);
    return res.status(500).json({ msg: 'Failed to update project details. Please try again.' });
  }
};

module.exports = {
  studentLogin,
  initiateTeamIdOtpLogin,
  verifyStudentOtp,
  changeStudentPassword,
  forgotStudentPassword,
  resetStudentPassword,
  studentLogout,
  getStudentProfile,
  getStudentDashboard,
  getStudentRegistrations,
  getStudentRegistrationDetails,
  getStudentTeamMembers,
  updateStudentTeamMember,
  removeStudentTeamMember,
  updateStudentLeaderPhoto,
  updateStudentMemberPhoto,
  updateStudentProjectDetails,
  getStudentAnnouncements,
  getStudentEventSchedule
};
