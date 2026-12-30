const EventTeam = require('../models/EventTeam');
const Counter = require('../models/Counter');
const SiteSetting = require('../models/SiteSetting');
const FailedRegistration = require('../models/FailedRegistration');
const StudentAccount = require('../models/StudentAccount');
const RegistrationOtp = require('../models/RegistrationOtp');
const {
  ensureStudentAccountForTeam,
  ensureRsvpRecordForTeam
} = require('../utils/studentProvisioning');
const {
  EVENT_DISPLAY_NAMES,
  EVENT_SIZE_LIMITS,
  getEventDisplay,
  buildTeamConfirmationEmailPayload,
  generateRegistrationLeaderOtpEmailHtml
} = require('../utils/mailer');
const {
  enqueueEmail,
  processSingleEmailLog,
  triggerBackgroundQueueDrain
} = require('../utils/emailWorker');
const {
  uploadProfilePhotoToCloudinary,
  deleteCloudinaryAsset,
  validateImageMagicBytes,
  verifyPhotoDeleteToken,
  isTrustedCloudinaryUrl
} = require('../utils/cloudinaryUpload');
const {
  PROJECT_EXHIBITION_EVENT,
  validateProjectDetailsPayload
} = require('../utils/projectDetails');

const FEST_EDITION_YEAR = '2027';
const MAX_EVENTS_PER_PERSON = 2;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const LEADER_OTP_EXPIRY_MINUTES = 10;
const LEADER_OTP_COOLDOWN_MS = 45 * 1000;
const LEADER_OTP_MAX_ATTEMPTS = 5;
const ALPHANUMERIC_OTP_REGEX = /^[A-Z0-9]{6}$/;

// Atomic lock keys prevent duplicate races across teamName, emails, and mobile numbers during bursts
const inFlightLocks = new Set();

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Persist any failed, conflicted, or crashed registration attempt with all filled details
 * so festival coordinators can inspect the exact error and contact participants directly.
 */
const recordFailedRegistration = async (req, meta = {}) => {
  try {
    const body = req?.body || {};
    const leaderMobile = String(body.leaderMobile || body.leader?.mobile || '').trim();
    const leaderWhatsapp = String(body.leaderWhatsapp || body.leader?.whatsapp || leaderMobile || '').trim();
    const leaderEmail = String(body.leaderEmail || body.leader?.email || '').trim().toLowerCase();
    const leaderName = String(body.leaderName || body.leader?.name || '').trim();

    const parsedMembers = Array.isArray(body.members)
      ? body.members.slice(0, 8).map((m) => ({
          name: String(m?.name || '').trim(),
          email: String(m?.email || '').trim().toLowerCase(),
          mobile: String(m?.mobile || '').trim()
        }))
      : [];

    const ip =
      req?.ip ||
      req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      req?.socket?.remoteAddress ||
      '';

    const clampedSize = Math.min(
      Math.max(parseInt(body.teamSize, 10) || parsedMembers.length + 1, 1),
      8
    );

    const sanitizedSummary = {
      teamName: String(body.teamName || '').trim().slice(0, 120),
      event: String(body.event || '').trim().slice(0, 60),
      teamSize: clampedSize,
      college: String(body.college || '').trim().slice(0, 180),
      branch: String(body.branch || '').trim().slice(0, 120),
      year: String(body.year || '').trim().slice(0, 40)
    };

    await FailedRegistration.create({
      errorType: meta.errorType || 'server_error',
      httpStatus: meta.httpStatus || 500,
      errorMessage: String(meta.errorMessage || 'Unknown registration issue').slice(0, 1000),
      errorField: String(meta.errorField || '').slice(0, 80),
      errorStep: Number.isFinite(meta.errorStep) ? meta.errorStep : 0,
      source: meta.source || 'backend_register',
      teamName: sanitizedSummary.teamName,
      leader: {
        name: leaderName,
        email: leaderEmail,
        mobile: leaderMobile,
        whatsapp: leaderWhatsapp
      },
      college: sanitizedSummary.college,
      customCollege: String(body.customCollege || '').trim().slice(0, 180),
      course: String(body.course || '').trim().slice(0, 80),
      branch: sanitizedSummary.branch,
      year: sanitizedSummary.year,
      event: sanitizedSummary.event,
      teamSize: clampedSize,
      members: parsedMembers,
      rawPayload: sanitizedSummary,
      userAgent: String(req?.headers?.['user-agent'] || '').slice(0, 300),
      clientIp: String(ip).slice(0, 120),
      followUpStatus: 'pending',
      occurredAt: new Date()
    });
  } catch (logErr) {
    console.warn('[FailedRegistration Log Error]', logErr.message);
  }
};

const getPublicSettings = async (req, res) => {
  try {
    const settings = await SiteSetting.getSettings();
    res.setHeader('Cache-Control', 'public, max-age=10');
    res.json({
      registrationOpen: settings.registrationOpen,
      closedMessage: settings.closedMessage,
      eventStatus: settings.eventStatus,
      broadcastBanner: settings.broadcastBanner
    });
  } catch (err) {
    console.error('Error fetching public settings:', err);
    res.status(500).json({ message: 'Error retrieving site settings' });
  }
};

/**
 * Shared validation against:
 * 1. Intra-squad duplicate emails & mobile numbers
 * 2. Globally unique teamName (case-insensitive)
 * 3. Per-event duplicate leader or teammate email/mobile
 * 4. Strict maximum limit of 2 events per participant (by email OR mobile across Leader + Members)
 */
const validateSquadUniquenessAndCaps = async ({
  teamName,
  leaderEmail,
  leaderMobile,
  leaderWhatsapp,
  event,
  members = [],
  excludeRegistrationId = null
}) => {
  const cleanTeamName = String(teamName || '').trim();
  const normLeaderEmail = String(leaderEmail || '').trim().toLowerCase();
  const normLeaderMobile = String(leaderMobile || '').trim();
  const normLeaderWhatsapp = String(leaderWhatsapp || normLeaderMobile || '').trim();

  // 1. Intra-squad uniqueness check (emails & mobiles within submitted form)
  const squadEmails = new Set(normLeaderEmail ? [normLeaderEmail] : []);
  const squadMobiles = new Set(normLeaderMobile ? [normLeaderMobile] : []);

  for (let i = 0; i < members.length; i += 1) {
    const m = members[i] || {};
    const mEmail = String(m.email || '').trim().toLowerCase();
    const mMobile = String(m.mobile || '').trim();

    if (mEmail) {
      if (squadEmails.has(mEmail)) {
        return {
          ok: false,
          field: `members.${i}.email`,
          step: 1,
          message: `Duplicate email "${mEmail}" within the same team. Every member must have a unique email.`
        };
      }
      squadEmails.add(mEmail);
    }

    if (mMobile) {
      if (squadMobiles.has(mMobile)) {
        return {
          ok: false,
          field: `members.${i}.mobile`,
          step: 1,
          message: `Duplicate mobile number "${mMobile}" within the same team. Every member must use their own mobile number.`
        };
      }
      squadMobiles.add(mMobile);
    }
  }

  // 2. Globally unique teamName (case-insensitive)
  if (cleanTeamName) {
    const teamNameQuery = {
      teamName: new RegExp(`^${escapeRegex(cleanTeamName)}$`, 'i')
    };
    if (excludeRegistrationId) {
      teamNameQuery._id = { $ne: excludeRegistrationId };
    }
    const existingTeamName = await EventTeam.findOne(teamNameQuery)
      .select('teamId teamName')
      .lean();

    if (existingTeamName) {
      return {
        ok: false,
        field: 'teamName',
        step: 0,
        message: `Team name "${existingTeamName.teamName}" is already registered. Please edit and pick another team name.`
      };
    }
  }

  // 3. Database-wide lookup for any email / mobile participation across events
  const allEmails = Array.from(squadEmails);
  const mobileSet = new Set(squadMobiles);
  if (normLeaderWhatsapp) mobileSet.add(normLeaderWhatsapp);
  const allMobiles = Array.from(mobileSet).filter(Boolean);

  if (allEmails.length === 0 && allMobiles.length === 0) {
    return { ok: true };
  }

  const orConditions = [];
  if (allEmails.length > 0) {
    orConditions.push({ 'leader.email': { $in: allEmails } });
    orConditions.push({ 'members.email': { $in: allEmails } });
  }
  if (allMobiles.length > 0) {
    orConditions.push({ 'leader.mobile': { $in: allMobiles } });
    orConditions.push({ 'leader.whatsapp': { $in: allMobiles } });
    orConditions.push({ 'members.mobile': { $in: allMobiles } });
  }

  const relatedQuery = excludeRegistrationId
    ? { _id: { $ne: excludeRegistrationId }, $or: orConditions }
    : { $or: orConditions };

  const relatedDocs = await EventTeam.find(relatedQuery)
    .select('teamId teamName event leader members')
    .lean();

  const eventsByEmail = new Map();
  const eventsByMobile = new Map();

  const recordParticipation = (map, key, evSlug) => {
    if (!key) return;
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(evSlug);
  };

  for (const doc of relatedDocs) {
    const evSlug = doc.event;
    if (doc.leader?.email) {
      recordParticipation(eventsByEmail, doc.leader.email.trim().toLowerCase(), evSlug);
    }
    if (doc.leader?.mobile) {
      recordParticipation(eventsByMobile, String(doc.leader.mobile).trim(), evSlug);
    }
    if (doc.leader?.whatsapp) {
      recordParticipation(eventsByMobile, String(doc.leader.whatsapp).trim(), evSlug);
    }
    for (const mem of doc.members || []) {
      if (mem?.email) {
        recordParticipation(eventsByEmail, mem.email.trim().toLowerCase(), evSlug);
      }
      if (mem?.mobile) {
        recordParticipation(eventsByMobile, String(mem.mobile).trim(), evSlug);
      }
    }
  }

  const targetEventLabel = event ? getEventDisplay(event) : 'this event';

  const checkPerson = (personLabel, email, mobile, emailField, mobileField, stepIndex) => {
    if (email) {
      const evs = eventsByEmail.get(email);
      if (evs) {
        if (event && evs.has(event)) {
          return {
            ok: false,
            field: emailField,
            step: stepIndex,
            message: `${personLabel} email "${email}" is already registered in ${targetEventLabel}. Please edit this email or pick a different event.`
          };
        }
        if (evs.size >= MAX_EVENTS_PER_PERSON) {
          return {
            ok: false,
            field: emailField,
            step: stepIndex,
            message: `${personLabel} ("${email}") has already reached the maximum limit of ${MAX_EVENTS_PER_PERSON} events per participant.`
          };
        }
      }
    }

    if (mobile) {
      const evs = eventsByMobile.get(mobile);
      if (evs) {
        if (event && evs.has(event)) {
          return {
            ok: false,
            field: mobileField,
            step: stepIndex,
            message: `${personLabel} mobile "${mobile}" is already registered in ${targetEventLabel}. Please edit this mobile number.`
          };
        }
        if (evs.size >= MAX_EVENTS_PER_PERSON) {
          return {
            ok: false,
            field: mobileField,
            step: stepIndex,
            message: `${personLabel} mobile "${mobile}" has already reached the maximum limit of ${MAX_EVENTS_PER_PERSON} events.`
          };
        }
      }
    }

    return null;
  };

  const leaderConflict = checkPerson(
    'Team Leader',
    normLeaderEmail,
    normLeaderMobile,
    'leaderEmail',
    'leaderMobile',
    0
  );
  if (leaderConflict) return leaderConflict;

  if (normLeaderWhatsapp && normLeaderWhatsapp !== normLeaderMobile) {
    const waConflict = checkPerson(
      'Team Leader WhatsApp',
      '',
      normLeaderWhatsapp,
      'leaderWhatsapp',
      'leaderWhatsapp',
      0
    );
    if (waConflict) return waConflict;
  }

  for (let i = 0; i < members.length; i += 1) {
    const m = members[i] || {};
    const mEmail = String(m.email || '').trim().toLowerCase();
    const mMobile = String(m.mobile || '').trim();
    const memberConflict = checkPerson(
      `Teammate #${i + 2}`,
      mEmail,
      mMobile,
      `members.${i}.email`,
      `members.${i}.mobile`,
      1
    );
    if (memberConflict) return memberConflict;
  }

  return { ok: true };
};

/**
 * Fast live step-level validation endpoint + capture of user-facing conflicts.
 */
const checkRegistrationAvailability = async (req, res) => {
  try {
    const {
      teamName,
      leaderEmail,
      leaderEmailVerificationToken,
      leaderMobile,
      leaderWhatsapp,
      event,
      members = []
    } = req.body || {};

    if (
      (teamName !== undefined && typeof teamName !== 'string') ||
      (leaderEmail !== undefined && typeof leaderEmail !== 'string') ||
      (leaderMobile !== undefined && typeof leaderMobile !== 'string') ||
      (leaderWhatsapp !== undefined && typeof leaderWhatsapp !== 'string') ||
      (event !== undefined && typeof event !== 'string') ||
      !Array.isArray(members)
    ) {
      return res.status(400).json({ message: 'Invalid field format in availability check' });
    }

    const result = await validateSquadUniquenessAndCaps({
      teamName,
      leaderEmail,
      leaderEmailVerificationToken,
      leaderMobile,
      leaderWhatsapp,
      event,
      members
    });

    if (!result.ok) {
      // Save user-encountered conflict details so admins can contact & help if needed
      await recordFailedRegistration(req, {
        errorType: 'validation_conflict',
        httpStatus: 409,
        errorMessage: result.message,
        errorField: result.field,
        errorStep: result.step,
        source: 'backend_check'
      });

      return res.status(200).json({
        available: false,
        field: result.field,
        step: result.step,
        message: result.message
      });
    }

    return res.status(200).json({ available: true });
  } catch (err) {
    console.error('[Availability Check Error]', err);
    await recordFailedRegistration(req, {
      errorType: 'server_error',
      httpStatus: 500,
      errorMessage: err.message || 'Availability check server failure',
      source: 'backend_check'
    });
    return res.status(500).json({ message: 'Unable to validate availability right now.' });
  }
};

/**
 * Backup client-side error reporter for network/timeout/unexpected browser issues
 * when submitting registration.
 */
const reportClientRegistrationIssue = async (req, res) => {
  try {
    const {
      errorMessage,
      errorType = 'client_submit_error',
      httpStatus = 0,
      errorField = '',
      errorStep = 0
    } = req.body || {};

    const ALLOWED_ISSUE_TYPES = new Set(['client_submit_error', 'network_timeout']);
    const safeErrorType = ALLOWED_ISSUE_TYPES.has(errorType) ? errorType : 'client_submit_error';
    const rawStatus = Number(httpStatus);
    const safeHttpStatus = Number.isInteger(rawStatus) ? Math.min(Math.max(rawStatus, 0), 599) : 0;

    if (!errorMessage || typeof errorMessage !== 'string') {
      return res.status(400).json({ message: 'errorMessage is required' });
    }

    await recordFailedRegistration(req, {
      errorType: safeErrorType,
      httpStatus: safeHttpStatus,
      errorMessage: errorMessage.slice(0, 500),
      errorField: typeof errorField === 'string' ? errorField.slice(0, 60) : '',
      errorStep: Number.isInteger(Number(errorStep)) ? Number(errorStep) : 0,
      source: 'frontend_fallback'
    });

    return res.status(201).json({ logged: true });
  } catch (err) {
    console.warn('[Client Issue Log Error]', err.message);
    return res.status(500).json({ logged: false });
  }
};

const uploadProfilePhoto = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer?.length) {
      return res.status(400).json({ message: 'Please choose an image file to upload' });
    }

    const magic = validateImageMagicBytes(req.file.buffer);
    if (!magic.valid) {
      return res.status(400).json({
        message: 'Invalid image file signature. Please upload a valid JPG, PNG, or WEBP photo.'
      });
    }

    const rawRole = typeof req.body?.role === 'string' ? req.body.role.trim().toLowerCase() : 'member';
    const role = rawRole === 'leader' ? 'leader' : 'member';

    const uploaded = await uploadProfilePhotoToCloudinary(req.file.buffer, { role });
    return res.status(200).json(uploaded);
  } catch (err) {
    console.error('[Profile Photo Upload Error]', err);
    return res.status(500).json({
      message: err?.message || 'Failed to upload profile photo. Please try again.'
    });
  }
};

const deleteProfilePhoto = async (req, res) => {
  try {
    const { publicId, deleteToken } = req.body || {};
    if (
      typeof publicId !== 'string' ||
      typeof deleteToken !== 'string' ||
      !verifyPhotoDeleteToken(publicId.trim(), deleteToken.trim())
    ) {
      return res.status(403).json({ message: 'Invalid photo deletion authorization token' });
    }

    await deleteCloudinaryAsset(publicId.trim());
    return res.status(200).json({ deleted: true });
  } catch (err) {
    console.warn('[Profile Photo Delete Error]', err?.message);
    return res.status(500).json({ message: 'Unable to remove photo right now' });
  }
};

/**
 * Send a 6-character alphanumeric OTP to verify Team Leader email ownership in Step 1.
 */
const sendLeaderVerificationOtp = async (req, res) => {
  try {
    const settings = await SiteSetting.getSettings();
    if (!settings.registrationOpen) {
      return res.status(403).json({
        message:
          settings.closedMessage ||
          'Online registrations for CROSSROADS 2k27 are currently closed.'
      });
    }

    const { leaderEmail, leaderName = '' } = req.body || {};
    const normalizedEmail = typeof leaderEmail === 'string' ? leaderEmail.trim().toLowerCase() : '';
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        field: 'leaderEmail',
        message: 'Please enter a valid Team Leader email address first.'
      });
    }

    const existing = await RegistrationOtp.findOne({ email: normalizedEmail });
    const now = new Date();
    if (
      existing?.lastSentAt &&
      now.getTime() - new Date(existing.lastSentAt).getTime() < LEADER_OTP_COOLDOWN_MS
    ) {
      const waitSec = Math.ceil(
        (LEADER_OTP_COOLDOWN_MS - (now.getTime() - new Date(existing.lastSentAt).getTime())) / 1000
      );
      return res.status(429).json({
        retryAfterSeconds: waitSec,
        message: `OTP already sent. Please check your inbox or wait ${waitSec}s to resend.`
      });
    }

    const otp = RegistrationOtp.generateAlphanumericOtp(6);
    const otpHash = RegistrationOtp.hashOtp(otp);
    const expiresAt = new Date(now.getTime() + LEADER_OTP_EXPIRY_MINUTES * 60 * 1000);

    await RegistrationOtp.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $set: {
          email: normalizedEmail,
          otpHash,
          expiresAt,
          attempts: 0,
          lastSentAt: now,
          verifiedAt: null
        }
      },
      { upsert: true, new: true }
    );

    const safeLeaderName =
      typeof leaderName === 'string' && leaderName.trim()
        ? leaderName.trim().slice(0, 120)
        : 'Team Leader';

    const mailResult = await enqueueEmail(
      {
        category: 'registration_leader_otp',
        to: [normalizedEmail],
        subject: `CROSSROADS 2k27 — Email Verification OTP (${otp})`,
        html: generateRegistrationLeaderOtpEmailHtml({
          leaderName: safeLeaderName,
          email: normalizedEmail,
          otp,
          expiresMinutes: LEADER_OTP_EXPIRY_MINUTES
        })
      },
      { sendImmediately: true, isManual: true }
    );

    if (!mailResult?.success && !mailResult?.queued) {
      await RegistrationOtp.updateOne(
        { email: normalizedEmail },
        { $set: { lastSentAt: null } }
      ).catch(() => {});
      return res.status(502).json({
        message: 'Unable to deliver verification OTP email right now. Please verify your email address and retry.'
      });
    }

    return res.status(200).json({
      sent: true,
      email: normalizedEmail,
      expiresInMinutes: LEADER_OTP_EXPIRY_MINUTES,
      cooldownSeconds: Math.ceil(LEADER_OTP_COOLDOWN_MS / 1000),
      message: `Alphanumeric OTP sent to ${normalizedEmail}.`
    });
  } catch (err) {
    console.error('[Send Leader Registration OTP Error]', err);
    return res.status(500).json({
      message: 'Failed to send verification OTP right now. Please retry.'
    });
  }
};

/**
 * Verify the 6-character alphanumeric OTP and issue a signed verification proof token.
 */
const verifyLeaderVerificationOtp = async (req, res) => {
  try {
    const { leaderEmail, otp } = req.body || {};
    const normalizedEmail = typeof leaderEmail === 'string' ? leaderEmail.trim().toLowerCase() : '';
    const cleanOtp = typeof otp === 'string' ? otp.trim().toUpperCase() : '';

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        field: 'leaderEmail',
        message: 'Valid Team Leader email address is required.'
      });
    }

    if (!ALPHANUMERIC_OTP_REGEX.test(cleanOtp)) {
      return res.status(400).json({
        field: 'leaderOtp',
        message: 'Enter the 6-character alphanumeric OTP sent to your email.'
      });
    }

    const record = await RegistrationOtp.findOne({ email: normalizedEmail }).select('+otpHash');
    if (!record || !record.otpHash || !record.expiresAt || record.expiresAt < new Date()) {
      if (record) {
        record.otpHash = '';
        record.expiresAt = null;
        await record.save();
      }
      return res.status(401).json({
        field: 'leaderOtp',
        message: 'OTP has expired or was not requested. Please request a new alphanumeric OTP.'
      });
    }

    if ((record.attempts || 0) >= LEADER_OTP_MAX_ATTEMPTS) {
      record.otpHash = '';
      record.expiresAt = null;
      await record.save();
      return res.status(429).json({
        field: 'leaderOtp',
        message: 'Too many invalid OTP attempts. Please request a new alphanumeric OTP.'
      });
    }

    const isValid = RegistrationOtp.verifyOtpHash(cleanOtp, record.otpHash);
    if (!isValid) {
      record.attempts = (record.attempts || 0) + 1;
      if (record.attempts >= LEADER_OTP_MAX_ATTEMPTS) {
        record.otpHash = '';
        record.expiresAt = null;
      }
      await record.save();
      return res.status(401).json({
        field: 'leaderOtp',
        remainingAttempts: Math.max(0, LEADER_OTP_MAX_ATTEMPTS - record.attempts),
        message: 'Incorrect alphanumeric OTP. Please check your email and try again.'
      });
    }

    record.otpHash = '';
    record.expiresAt = null;
    record.attempts = 0;
    record.verifiedAt = new Date();
    await record.save();

    const verificationToken = RegistrationOtp.signVerificationToken(normalizedEmail);
    return res.status(200).json({
      verified: true,
      email: normalizedEmail,
      verificationToken,
      message: 'Leader email verified successfully!'
    });
  } catch (err) {
    console.error('[Verify Leader Registration OTP Error]', err);
    return res.status(500).json({
      message: 'Failed to verify OTP right now. Please try again.'
    });
  }
};

/**
 * Scaled MERN registration handler enforcing strict uniqueness, max 2 events per participant,
 * HIET/CR/2027/XXX team IDs, automatic issue logging on any failure, and single email delivery.
 */
const registerEventTeam = async (req, res) => {
  const acquiredLocks = [];

  try {
    const settings = await SiteSetting.getSettings();
    if (!settings.registrationOpen) {
      const msg =
        settings.closedMessage ||
        'Online registrations for CROSSROADS 2k27 are currently closed.';
      await recordFailedRegistration(req, {
        errorType: 'closed_gate',
        httpStatus: 403,
        errorMessage: msg,
        source: 'backend_register'
      });
      return res.status(403).json({ message: msg });
    }

    const {
      teamName,
      leaderName,
      leaderEmail,
      leaderEmailVerificationToken,
      leaderMobile,
      leaderWhatsapp,
      leaderPhoto,
      leaderPhotoPublicId,
      college,
      course,
      branch,
      year,
      event,
      teamSize,
      members = []
    } = req.body || {};

    const failAndLog = async (status, payloadObj, errorType = 'validation_conflict') => {
      await recordFailedRegistration(req, {
        errorType,
        httpStatus: status,
        errorMessage: payloadObj.message,
        errorField: payloadObj.field || '',
        errorStep: typeof payloadObj.step === 'number' ? payloadObj.step : 0,
        source: 'backend_register'
      });
      return res.status(status).json(payloadObj);
    };

    if (settings.eventStatus) {
      const isEventOpen =
        typeof settings.eventStatus.get === 'function'
          ? settings.eventStatus.get(event)
          : settings.eventStatus[event];

      if (isEventOpen === false) {
        return failAndLog(
          403,
          {
            field: 'event',
            step: 0,
            message: `Registrations for "${getEventDisplay(event)}" are currently closed.`
          },
          'closed_gate'
        );
      }
    }

    if (
      typeof teamName !== 'string' ||
      typeof leaderName !== 'string' ||
      typeof leaderEmail !== 'string' ||
      !teamName.trim() ||
      !leaderName.trim() ||
      !leaderEmail.trim() ||
      !leaderMobile ||
      !leaderWhatsapp
    ) {
      return failAndLog(400, { step: 0, message: 'Leader details are required' });
    }

    if (
      typeof college !== 'string' ||
      typeof branch !== 'string' ||
      typeof year !== 'string' ||
      !college.trim() ||
      !branch.trim() ||
      !year.trim()
    ) {
      return failAndLog(400, {
        step: 0,
        message: 'College, branch, and academic year are required'
      });
    }

    const normalizedLeaderEmail = leaderEmail.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedLeaderEmail)) {
      return failAndLog(400, {
        field: 'leaderEmail',
        step: 0,
        message: 'Valid leader email address is required'
      });
    }

    if (
      !RegistrationOtp.verifyVerificationToken(
        leaderEmailVerificationToken,
        normalizedLeaderEmail
      )
    ) {
      return failAndLog(400, {
        field: 'leaderEmail',
        step: 0,
        message: 'Team Leader email must be verified with the alphanumeric OTP before registering.'
      });
    }

    const cleanLeaderMobile = String(leaderMobile).trim();
    const cleanLeaderWhatsapp = String(leaderWhatsapp).trim();
    if (!PHONE_REGEX.test(cleanLeaderMobile)) {
      return failAndLog(400, {
        field: 'leaderMobile',
        step: 0,
        message: 'Valid 10-digit Indian calling number is required'
      });
    }
    if (!PHONE_REGEX.test(cleanLeaderWhatsapp)) {
      return failAndLog(400, {
        field: 'leaderWhatsapp',
        step: 0,
        message: 'Valid 10-digit Indian WhatsApp number is required'
      });
    }

    const cleanLeaderPhoto = typeof leaderPhoto === 'string' ? leaderPhoto.trim() : '';
    const cleanLeaderPhotoPublicId =
      typeof leaderPhotoPublicId === 'string' ? leaderPhotoPublicId.trim().slice(0, 240) : '';
    if (!cleanLeaderPhoto || !isTrustedCloudinaryUrl(cleanLeaderPhoto)) {
      return failAndLog(400, {
        field: 'leaderPhoto',
        step: 0,
        message: 'Valid Team Leader profile photo is required'
      });
    }

    if (!event || !Object.prototype.hasOwnProperty.call(EVENT_DISPLAY_NAMES, event)) {
      return failAndLog(400, {
        field: 'event',
        step: 0,
        message: 'Invalid or unknown event selected'
      });
    }

    const teamSizeStr = String(teamSize ?? '').trim();
    const teamSizeNum = /^\d+$/.test(teamSizeStr) ? Number(teamSizeStr) : NaN;
    const [minSize, maxSize] = EVENT_SIZE_LIMITS[event] || [1, 4];
    const eventDisplay = getEventDisplay(event);

    if (!Number.isInteger(teamSizeNum) || teamSizeNum < minSize || teamSizeNum > maxSize) {
      return failAndLog(400, {
        field: 'teamSize',
        step: 0,
        message: `For "${eventDisplay}", team size must be between ${minSize} and ${maxSize} (including leader)`
      });
    }

    let validatedProjectDetails = null;
    if (event === PROJECT_EXHIBITION_EVENT) {
      const projectValidation = validateProjectDetailsPayload(req.body || {});
      if (!projectValidation.ok) {
        return failAndLog(400, {
          field: projectValidation.field,
          step: 0,
          message: projectValidation.message
        });
      }
      const nowProj = new Date();
      validatedProjectDetails = {
        ...projectValidation.cleaned,
        submittedAt: nowProj,
        updatedAt: nowProj
      };
    }

    const sanitizedMembers = [];
    if (teamSizeNum > 1) {
      if (!Array.isArray(members) || members.length !== teamSizeNum - 1) {
        return failAndLog(400, {
          step: 1,
          message: `Exactly ${teamSizeNum - 1} additional team member(s) required`
        });
      }
      for (let i = 0; i < members.length; i += 1) {
        const m = members[i];
        const mName = m?.name?.trim();
        const mEmail = m?.email?.trim().toLowerCase();
        const mMobile = String(m?.mobile || '').trim();
        if (!mName) {
          return failAndLog(400, {
            field: `members.${i}.name`,
            step: 1,
            message: `Full name is required for Teammate #${i + 2}`
          });
        }
        if (!mEmail || !EMAIL_REGEX.test(mEmail)) {
          return failAndLog(400, {
            field: `members.${i}.email`,
            step: 1,
            message: `Valid email address is required for Teammate #${i + 2}`
          });
        }
        if (!mMobile || !PHONE_REGEX.test(mMobile)) {
          return failAndLog(400, {
            field: `members.${i}.mobile`,
            step: 1,
            message: `Valid 10-digit mobile number is required for Teammate #${i + 2}`
          });
        }
        const mPhoto = typeof m?.photo === 'string' ? m.photo.trim() : '';
        const mPhotoPublicId =
          typeof m?.photoPublicId === 'string' ? m.photoPublicId.trim().slice(0, 240) : '';
        if (!mPhoto || !isTrustedCloudinaryUrl(mPhoto)) {
          return failAndLog(400, {
            field: `members.${i}.photo`,
            step: 1,
            message: `Valid profile photo is required for Teammate #${i + 2}`
          });
        }
        sanitizedMembers.push({
          memberId: EventTeam.generateMemberId(),
          name: mName,
          email: mEmail,
          mobile: mMobile,
          college: String(m?.college || college || '').trim().slice(0, 180),
          course: String(m?.course || course || '').trim().slice(0, 80),
          year: String(m?.year || year || '').trim().slice(0, 40),
          photo: mPhoto,
          photoPublicId: mPhotoPublicId
        });
      }
    }

    const candidateKeys = [
      `team:${teamName.trim().toLowerCase()}`,
      `email:${normalizedLeaderEmail}`,
      `mob:${cleanLeaderMobile}`,
      ...sanitizedMembers.flatMap((m) => [`email:${m.email}`, `mob:${m.mobile}`])
    ];

    for (const key of candidateKeys) {
      if (inFlightLocks.has(key)) {
        return failAndLog(409, {
          message:
            'A concurrent registration with overlapping credentials is already in progress. Please wait and retry.'
        });
      }
    }
    candidateKeys.forEach((k) => {
      inFlightLocks.add(k);
      acquiredLocks.push(k);
    });

    const check = await validateSquadUniquenessAndCaps({
      teamName: teamName.trim(),
      leaderEmail: normalizedLeaderEmail,
      leaderMobile: cleanLeaderMobile,
      leaderWhatsapp: cleanLeaderWhatsapp,
      event,
      members: sanitizedMembers
    });

    if (!check.ok) {
      return failAndLog(409, {
        field: check.field,
        step: check.step,
        message: check.message
      });
    }

    const counterId = `event_${FEST_EDITION_YEAR}`;
    let newTeam = null;
    let finalTeamId = '';

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const counter = await Counter.findByIdAndUpdate(
        counterId,
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );
      const serial = String(counter.seq).padStart(3, '0');
      finalTeamId = `HIET/CR/${FEST_EDITION_YEAR}/${serial}`;

      try {
        newTeam = await EventTeam.create({
          teamId: finalTeamId,
          teamName: teamName.trim(),
          leader: {
            name: leaderName.trim(),
            email: normalizedLeaderEmail,
            mobile: cleanLeaderMobile,
            whatsapp: cleanLeaderWhatsapp,
            photo: cleanLeaderPhoto,
            photoPublicId: cleanLeaderPhotoPublicId
          },
          college: college.trim(),
          course: typeof course === 'string' ? course.trim().slice(0, 80) : '',
          branch: branch.trim(),
          year: year.trim(),
          event,
          ...(validatedProjectDetails ? { projectDetails: validatedProjectDetails } : {}),
          teamSize: teamSizeNum,
          members: sanitizedMembers,
          status: 'pending',
          confirmationEmailQueued: true,
          appliedAt: new Date()
        });
        break;
      } catch (createErr) {
        if (createErr?.code === 11000 && attempt < 2) {
          continue;
        }
        throw createErr;
      }
    }

    // Provision/link Team Leader StudentAccount (preserves existing password if already registered) & base RSVPRecord
    let isNewStudentAccount = false;
    try {
      const provisioned = await ensureStudentAccountForTeam(newTeam);
      isNewStudentAccount = Boolean(provisioned?.isNewAccount);
      await ensureRsvpRecordForTeam(newTeam, provisioned?.account?._id || null);
    } catch (provErr) {
      console.warn('[Student Account Provisioning Warning]', provErr.message);
    }

    // Mark any prior pending failed attempt by this leader/event as auto-resolved so coordinators know!
    FailedRegistration.updateMany(
      {
        'leader.email': normalizedLeaderEmail,
        event,
        followUpStatus: 'pending'
      },
      {
        $set: {
          followUpStatus: 'resolved',
          adminNote: `Auto-resolved: Completed registration (${finalTeamId})`
        }
      }
    ).catch(() => {});

    // Strictly single idempotent email enqueue & dispatch
    try {
      const payload = buildTeamConfirmationEmailPayload(newTeam, false, {
        isNewStudentAccount,
        tempPassword: isNewStudentAccount ? StudentAccount.DEFAULT_TEMP_PASSWORD : ''
      });
      const queuedResult = await enqueueEmail(payload, {
        sendImmediately: false,
        isManual: false
      });

      if (process.env.VERCEL && queuedResult?.log) {
        await Promise.race([
          processSingleEmailLog(queuedResult.log),
          new Promise((resolve) => setTimeout(resolve, 1400))
        ]);
      } else {
        triggerBackgroundQueueDrain();
      }
    } catch (mailErr) {
      console.warn('Confirmation email queue error (team registered safely):', mailErr.message);
    }

    return res.status(201).json({
      message: 'Team registered successfully',
      teamId: finalTeamId,
      isNewStudentAccount,
      studentLoginEmail: normalizedLeaderEmail
    });
  } catch (err) {
    console.error('[Event Registration Error]', err);
    await recordFailedRegistration(req, {
      errorType: 'server_error',
      httpStatus: 500,
      errorMessage: err.message || 'Server error during registration',
      source: 'backend_register'
    });
    return res.status(500).json({ message: 'Server error during registration' });
  } finally {
    for (const k of acquiredLocks) {
      inFlightLocks.delete(k);
    }
  }
};

module.exports = {
  registerEventTeam,
  checkRegistrationAvailability,
  reportClientRegistrationIssue,
  getPublicSettings,
  uploadProfilePhoto,
  deleteProfilePhoto,
  sendLeaderVerificationOtp,
  verifyLeaderVerificationOtp,
  validateSquadUniquenessAndCaps,
  recordFailedRegistration
};
