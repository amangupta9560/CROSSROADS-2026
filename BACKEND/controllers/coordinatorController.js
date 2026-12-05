const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Coordinator = require('../models/Coordinator');
const EventTeam = require('../models/EventTeam');
const EmailLog = require('../models/EmailLog');
const SiteSetting = require('../models/SiteSetting');
const { resolveAuthorizedEvent } = require('../middleware/coordinatorAuth');
const { EVENT_CATALOG } = require('../utils/eventCatalog');
const { buildFormattedRegistrationWorkbook } = require('../utils/excelReport');
const { enqueueBatchEmails } = require('../utils/emailWorker');
const {
  BRAND_NAME,
  FRONTEND_URL,
  getEventDisplay,
  getUniqueMemberEmails,
  buildUnifiedAdminDispatchHtml
} = require('../utils/mailer');
const {
  asString,
  escapeRegex,
  buildRegistrationFilterQuery
} = require('../utils/queryBuilder');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

const signCoordinatorToken = (coord) =>
  jwt.sign(
    {
      id: coord._id.toString(),
      role: 'coordinator',
      email: coord.email
    },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '8h' }
  );

const formatAssignedEventsMeta = (eventIds = []) =>
  eventIds
    .map((id) => EVENT_CATALOG[id] || { id, name: getEventDisplay(id), category: 'Fest Arena' })
    .filter(Boolean);

const sanitizeSafeCoordinator = (coord) => ({
  id: coord._id?.toString?.() || coord.id,
  name: coord.name,
  email: coord.email,
  role: 'coordinator',
  eventIds: Array.isArray(coord.eventIds) ? coord.eventIds : [],
  mustChangePassword: Boolean(coord.mustChangePassword)
});

/**
 * Build strictly event-locked MongoDB filter query for coordinator searches & exports.
 * Neutralizes `track` & `event` query overrides so event isolation cannot be bypassed.
 */
const buildCoordinatorScopedQuery = (rawFilters = {}, authorizedEventId) => {
  const safeInput = rawFilters && typeof rawFilters === 'object' ? rawFilters : {};
  const baseQuery = buildRegistrationFilterQuery(
    {
      ...safeInput,
      event: authorizedEventId,
      track: 'all'
    },
    { includeSearchRegex: false }
  );

  // Force event lock unconditionally after builder
  baseQuery.event = authorizedEventId;

  const search = asString(safeInput.search);
  if (!search) {
    return baseQuery;
  }

  const rx = new RegExp(escapeRegex(search.slice(0, 120)), 'i');
  const searchOr = [
    { teamId: rx },
    { teamName: rx },
    { college: rx },
    { branch: rx },
    { 'leader.name': rx },
    { 'leader.email': rx },
    { 'leader.mobile': rx },
    { 'leader.whatsapp': rx },
    { 'members.name': rx },
    { 'members.email': rx },
    { 'members.mobile': rx }
  ];

  return {
    $and: [baseQuery, { $or: searchOr }]
  };
};

// POST /api/coordinator/login
const coordinatorLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return res.status(500).json({ msg: 'Authentication configuration missing on server' });
    }

    const inputEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!inputEmail || typeof password !== 'string' || !password) {
      return res.status(400).json({ msg: 'Email and password are required' });
    }

    const coord = await Coordinator.findOne({ email: inputEmail }).select('+passwordHash');

    if (coord && !coord.isActive) {
      return res.status(403).json({
        msg: 'This coordinator account has been deactivated. Contact Admin.'
      });
    }

    if (coord?.lockUntil && coord.lockUntil > new Date()) {
      const waitMins = Math.max(1, Math.ceil((coord.lockUntil.getTime() - Date.now()) / 60000));
      return res.status(423).json({
        msg: `Account locked due to repeated failed attempts. Try again in ${waitMins} minute(s).`
      });
    }

    if (!coord || !coord.verifyPassword(password)) {
      if (coord) {
        coord.failedLoginAttempts = (coord.failedLoginAttempts || 0) + 1;
        if (coord.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
          coord.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        }
        await coord.save();
      }
      return res.status(401).json({ msg: 'Invalid coordinator email or password' });
    }

    coord.failedLoginAttempts = 0;
    coord.lockUntil = null;
    coord.lastLoginAt = new Date();
    await coord.save();

    const token = signCoordinatorToken(coord);
    const assignedEvents = formatAssignedEventsMeta(coord.eventIds);

    return res.json({
      token,
      coordinator: sanitizeSafeCoordinator(coord),
      assignedEvents
    });
  } catch (err) {
    console.error('Coordinator login error:', err);
    return res.status(500).json({ msg: 'Coordinator authentication failed' });
  }
};

// GET /api/coordinator/me
const getCoordinatorProfile = async (req, res) => {
  return res.json({
    coordinator: req.coordinator,
    assignedEvents: formatAssignedEventsMeta(req.coordinator.eventIds)
  });
};

// POST /api/coordinator/change-password
const changeCoordinatorPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({ msg: 'Current and new passwords are required' });
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ msg: 'New password must be between 8 and 128 characters' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ msg: 'New password must be different from your current password' });
    }

    const coord = await Coordinator.findOne({ _id: req.coordinator.id, isActive: true }).select('+passwordHash');
    if (!coord) {
      return res.status(404).json({ msg: 'Coordinator account not found' });
    }
    if (!coord.verifyPassword(currentPassword)) {
      return res.status(401).json({ msg: 'Current password is incorrect' });
    }

    coord.passwordHash = Coordinator.hashPassword(newPassword);
    coord.mustChangePassword = false;
    coord.passwordChangedAt = new Date();
    coord.failedLoginAttempts = 0;
    coord.lockUntil = null;
    await coord.save();

    const freshToken = signCoordinatorToken(coord);
    return res.json({
      msg: 'Password updated successfully',
      token: freshToken,
      coordinator: sanitizeSafeCoordinator(coord),
      assignedEvents: formatAssignedEventsMeta(coord.eventIds)
    });
  } catch (err) {
    console.error('Coordinator change password error:', err);
    return res.status(500).json({ msg: 'Failed to update password' });
  }
};

// GET /api/coordinator/dashboard
const getCoordinatorDashboard = async (req, res) => {
  try {
    const requestedEvent = req.query?.eventId ?? req.query?.event;
    const targetEventId = resolveAuthorizedEvent(req, res, requestedEvent);
    if (!targetEventId) return;

    const [statsAgg, facetFilters, settings] = await Promise.all([
      EventTeam.aggregate([
        { $match: { event: targetEventId } },
        {
          $project: {
            effectiveSize: { $ifNull: ['$teamSize', 1] },
            effectiveStatus: { $ifNull: ['$status', 'pending'] },
            collegeTrim: { $trim: { input: { $ifNull: ['$college', ''] } } }
          }
        },
        {
          $group: {
            _id: null,
            totalTeams: { $sum: 1 },
            totalParticipants: { $sum: '$effectiveSize' },
            pendingCount: { $sum: { $cond: [{ $eq: ['$effectiveStatus', 'pending'] }, 1, 0] } },
            verifiedCount: { $sum: { $cond: [{ $eq: ['$effectiveStatus', 'verified'] }, 1, 0] } },
            checkedInCount: { $sum: { $cond: [{ $eq: ['$effectiveStatus', 'checked-in'] }, 1, 0] } },
            rejectedCount: { $sum: { $cond: [{ $eq: ['$effectiveStatus', 'rejected'] }, 1, 0] } },
            colleges: { $addToSet: '$collegeTrim' }
          }
        }
      ]),
      EventTeam.aggregate([
        { $match: { event: targetEventId } },
        {
          $group: {
            _id: null,
            colleges: { $addToSet: '$college' },
            branches: { $addToSet: '$branch' },
            years: { $addToSet: '$year' }
          }
        }
      ]),
      SiteSetting.getSettings()
    ]);

    const agg = statsAgg[0] || {
      totalTeams: 0,
      totalParticipants: 0,
      pendingCount: 0,
      verifiedCount: 0,
      checkedInCount: 0,
      rejectedCount: 0,
      colleges: []
    };

    const rawFilters = facetFilters[0] || { colleges: [], branches: [], years: [] };
    const cleanSorted = (arr = []) =>
      arr
        .map((v) => String(v || '').trim())
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));

    const isEventOpen =
      settings?.eventStatus && typeof settings.eventStatus.get === 'function'
        ? settings.eventStatus.get(targetEventId) !== false
        : settings?.eventStatus?.[targetEventId] !== false;

    return res.json({
      coordinator: req.coordinator,
      assignedEvents: formatAssignedEventsMeta(req.coordinator.eventIds),
      activeEvent: {
        ...(EVENT_CATALOG[targetEventId] || {
          id: targetEventId,
          name: getEventDisplay(targetEventId)
        }),
        registrationOpen: Boolean(settings?.registrationOpen) && isEventOpen
      },
      stats: {
        totalTeams: agg.totalTeams,
        totalParticipants: agg.totalParticipants,
        totalColleges: (agg.colleges || []).filter(Boolean).length,
        statusBreakdown: {
          pending: agg.pendingCount,
          verified: agg.verifiedCount,
          checkedIn: agg.checkedInCount,
          rejected: agg.rejectedCount
        }
      },
      filterOptions: {
        colleges: cleanSorted(rawFilters.colleges),
        branches: cleanSorted(rawFilters.branches),
        years: cleanSorted(rawFilters.years)
      }
    });
  } catch (err) {
    console.error('Coordinator dashboard error:', err);
    return res.status(500).json({ msg: 'Failed to load coordinator dashboard' });
  }
};

// GET /api/coordinator/registrations
const getCoordinatorRegistrations = async (req, res) => {
  try {
    const requestedEvent = req.query?.eventId ?? req.query?.event;
    const targetEventId = resolveAuthorizedEvent(req, res, requestedEvent);
    if (!targetEventId) return;

    const query = buildCoordinatorScopedQuery(req.query, targetEventId);
    const page = Math.max(parseInt(req.query?.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query?.limit, 10) || 100, 1), 300);

    const [teams, totalMatched] = await Promise.all([
      EventTeam.find(query)
        .sort({ appliedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('teamId teamName leader college branch year event teamSize members status appliedAt')
        .lean(),
      EventTeam.countDocuments(query)
    ]);

    return res.json({
      eventId: targetEventId,
      eventName: getEventDisplay(targetEventId),
      totalMatched,
      page,
      limit,
      registrations: teams
    });
  } catch (err) {
    console.error('Coordinator registrations fetch error:', err);
    return res.status(500).json({ msg: 'Failed to load event registrations' });
  }
};

// GET /api/coordinator/registrations/:id
const getCoordinatorRegistrationById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ msg: 'Invalid registration ID format' });
    }

    const assigned = Array.isArray(req.coordinator?.eventIds) ? req.coordinator.eventIds : [];
    if (assigned.length === 0) {
      return res.status(403).json({
        code: 'NO_EVENT_ASSIGNED',
        msg: 'No event assigned to your coordinator account'
      });
    }

    const requestedEvent = req.query?.eventId ?? req.query?.event;
    let eventFilter = { $in: assigned };
    if (requestedEvent) {
      const targetEventId = resolveAuthorizedEvent(req, res, requestedEvent);
      if (!targetEventId) return;
      eventFilter = targetEventId;
    }

    const team = await EventTeam.findOne({
      _id: req.params.id,
      event: eventFilter
    })
      .select('teamId teamName leader college branch year event teamSize members status appliedAt')
      .lean();

    if (!team) {
      return res.status(404).json({ msg: 'Registration not found for your assigned event(s)' });
    }

    return res.json({ registration: team });
  } catch (err) {
    console.error('Coordinator registration detail error:', err);
    return res.status(500).json({ msg: 'Failed to retrieve registration details' });
  }
};

// GET /api/coordinator/export
const exportCoordinatorExcel = async (req, res) => {
  try {
    const requestedEvent = req.query?.eventId ?? req.query?.event;
    const targetEventId = resolveAuthorizedEvent(req, res, requestedEvent);
    if (!targetEventId) return;

    const query = buildCoordinatorScopedQuery(req.query, targetEventId);
    const teams = await EventTeam.find(query).sort({ appliedAt: -1 }).lean();

    if (teams.length === 0) {
      return res.status(404).json({ msg: 'No registrations match the current filters to export' });
    }

    const eventLabel = getEventDisplay(targetEventId);
    // Read-only export: does NOT update `exported` flags in MongoDB
    const workbook = await buildFormattedRegistrationWorkbook(teams, `${eventLabel} (Coordinator Export)`);
    const safeSlug = targetEventId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `CROSSROADS_2k27_${safeSlug}_${new Date().toISOString().split('T')[0]}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    return res.end();
  } catch (err) {
    console.error('Coordinator Excel export error:', err);
    return res.status(500).json({ msg: 'Event Excel export failed' });
  }
};

// GET /api/coordinator/attendance-sheet
const exportCoordinatorAttendancePdf = async (req, res) => {
  try {
    const requestedEvent = req.query?.eventId ?? req.query?.event;
    const targetEventId = resolveAuthorizedEvent(req, res, requestedEvent);
    if (!targetEventId) return;

    const query = buildCoordinatorScopedQuery(req.query, targetEventId);
    const teams = await EventTeam.find(query)
      .sort({ teamId: 1, appliedAt: 1 })
      .select('teamId teamName leader college branch year event teamSize members status appliedAt')
      .lean();

    if (teams.length === 0) {
      return res.status(404).json({ msg: 'No registrations match the current filters for attendance sheet' });
    }

    const activeFilters = [];
    if (asString(req.query?.collegeType) && asString(req.query?.collegeType) !== 'all') {
      activeFilters.push(`College=${asString(req.query.collegeType).toUpperCase()}`);
    }
    if (asString(req.query?.specificCollege) && asString(req.query?.specificCollege) !== 'all') {
      activeFilters.push(asString(req.query.specificCollege));
    }
    if (asString(req.query?.status) && asString(req.query?.status) !== 'all') {
      activeFilters.push(`Status=${asString(req.query.status)}`);
    }
    if (asString(req.query?.search)) {
      activeFilters.push(`Search="${asString(req.query.search).slice(0, 24)}"`);
    }

    const { buildAttendanceSheetPdf } = require('../utils/attendancePdf');
    const pdfBuffer = await buildAttendanceSheetPdf({
      teams,
      eventId: targetEventId,
      coordinatorName: req.coordinator?.name || '',
      filterSummary: activeFilters.join(', ')
    });

    const safeSlug = targetEventId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `CROSSROADS_2k27_${safeSlug}_Attendance_Sheet_${new Date().toISOString().split('T')[0]}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    console.error('Coordinator attendance PDF error:', err);
    return res.status(500).json({ msg: 'Failed to generate attendance sheet PDF' });
  }
};

// GET /api/coordinator/email-logs
const getCoordinatorEmailLogs = async (req, res) => {
  try {
    const requestedEvent = req.query?.eventId ?? req.query?.event;
    const targetEventId = resolveAuthorizedEvent(req, res, requestedEvent);
    if (!targetEventId) return;

    const status = asString(req.query?.status) || 'all';
    const search = asString(req.query?.search);
    const cappedLimit = Math.min(Math.max(parseInt(req.query?.limit, 10) || 60, 1), 200);

    const conditions = [
      { event: targetEventId },
      { category: { $in: ['registration_confirmation', 'conditional_email', 'broadcast', 'manual_resend'] } }
    ];

    if (status !== 'all' && ['queued', 'sending', 'sent', 'failed'].includes(status)) {
      conditions.push({ status });
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search.slice(0, 120)), 'i');
      conditions.push({
        $or: [{ to: rx }, { cc: rx }, { subject: rx }, { teamId: rx }]
      });
    }

    const query = conditions.length > 1 ? { $and: conditions } : conditions[0];

    const [logs, statsFacet] = await Promise.all([
      EmailLog.find(query)
        .sort({ createdAt: -1 })
        .limit(cappedLimit)
        .select('category status to cc subject teamId event sentVia lastError queuedAt sentAt createdAt')
        .lean(),
      EmailLog.aggregate([
        { $match: { event: targetEventId } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ])
    ]);

    const counts = { total: 0, queued: 0, sending: 0, sent: 0, failed: 0 };
    statsFacet.forEach((s) => {
      counts[s._id] = s.count;
      counts.total += s.count;
    });

    return res.json({
      eventId: targetEventId,
      eventName: getEventDisplay(targetEventId),
      logs,
      stats: counts
    });
  } catch (err) {
    console.error('Coordinator email logs error:', err);
    return res.status(500).json({ msg: 'Failed to fetch event email logs' });
  }
};

// POST /api/coordinator/email/preview & POST /api/coordinator/email/send
const dispatchCoordinatorEventEmail = async (req, res, forcePreviewOnly = false) => {
  try {
    const body = req.body || {};
    const requestedEvent = body.eventId ?? body.event ?? req.query?.eventId;
    const targetEventId = resolveAuthorizedEvent(req, res, requestedEvent);
    if (!targetEventId) return;

    const filterInput = body.filter && typeof body.filter === 'object' ? body.filter : {};
    const query = buildCoordinatorScopedQuery(filterInput, targetEventId);
    const matchedTeams = await EventTeam.find(query).lean();

    const uniqueRecipientSet = new Set();
    const validTeams = [];

    matchedTeams.forEach((t) => {
      const leaderEmail = t.leader?.email?.trim();
      if (!leaderEmail) return;
      validTeams.push(t);
      uniqueRecipientSet.add(leaderEmail.toLowerCase());
      getUniqueMemberEmails(t).forEach((mEmail) => {
        uniqueRecipientSet.add(mEmail.toLowerCase());
      });
    });

    const isPreview = forcePreviewOnly || Boolean(body.previewOnly);
    if (isPreview) {
      return res.json({
        eventId: targetEventId,
        eventName: getEventDisplay(targetEventId),
        totalMatchedTeams: validTeams.length,
        totalRecipients: uniqueRecipientSet.size,
        sampleRecipients: validTeams.slice(0, 6).map((t) => ({
          name: t.leader.name,
          email: t.leader.email.trim(),
          ccCount: getUniqueMemberEmails(t).length,
          teamName: t.teamName,
          teamId: t.teamId,
          eventDisplay: getEventDisplay(targetEventId)
        }))
      });
    }

    const subject = asString(body.subject).slice(0, 200);
    const headline = asString(body.headline).slice(0, 160);
    const message = asString(body.message).slice(0, 4000);
    const urgency = ['normal', 'important', 'urgent'].includes(body.urgency) ? body.urgency : 'normal';

    if (!subject || !message) {
      return res.status(400).json({ msg: 'Email subject and message body are required' });
    }

    if (validTeams.length === 0) {
      return res.status(400).json({ msg: 'No participants in your assigned event match these filters' });
    }

    let accentColor = '#c88c32';
    let badgeText = `${getEventDisplay(targetEventId).toUpperCase()} UPDATE`;
    if (urgency === 'urgent') {
      accentColor = '#DC2626';
      badgeText = `URGENT — ${getEventDisplay(targetEventId).toUpperCase()}`;
    } else if (urgency === 'important') {
      accentColor = '#D97706';
      badgeText = `IMPORTANT — ${getEventDisplay(targetEventId).toUpperCase()}`;
    }

    const payloads = validTeams.map((team) => {
      const leaderEmail = team.leader.email.trim();
      const ccMembers = getUniqueMemberEmails(team);
      const html = buildUnifiedAdminDispatchHtml(team, {
        headline: headline || `${BRAND_NAME} · ${getEventDisplay(targetEventId)} Update`,
        message,
        badgeText,
        accentColor,
        ctaText: `View ${getEventDisplay(targetEventId)} Schedule`,
        ctaLink: `${FRONTEND_URL}/schedule`
      });

      return {
        category: 'conditional_email',
        to: [leaderEmail],
        cc: ccMembers,
        subject,
        html,
        teamId: team.teamId,
        teamRef: team._id,
        event: targetEventId
      };
    });

    const batchResult = await enqueueBatchEmails(payloads);

    return res.json({
      success: true,
      eventId: targetEventId,
      msg: `Event update queued/sent for ${validTeams.length} team(s) (${uniqueRecipientSet.size} participants)! Sent: ${batchResult.sent}, Queued: ${batchResult.remainingQueued}, Failed: ${batchResult.failed}.`,
      sentCount: batchResult.sent,
      failedCount: batchResult.failed,
      remainingQueued: batchResult.remainingQueued,
      totalMatchedTeams: validTeams.length,
      totalRecipients: uniqueRecipientSet.size
    });
  } catch (err) {
    console.error('Coordinator email dispatch error:', err);
    return res.status(500).json({ msg: 'Failed to send event-scoped email' });
  }
};

const previewCoordinatorEventEmail = (req, res) => dispatchCoordinatorEventEmail(req, res, true);
const sendCoordinatorEventEmail = (req, res) => dispatchCoordinatorEventEmail(req, res, false);

module.exports = {
  buildCoordinatorScopedQuery,
  coordinatorLogin,
  getCoordinatorProfile,
  changeCoordinatorPassword,
  getCoordinatorDashboard,
  getCoordinatorRegistrations,
  getCoordinatorRegistrationById,
  exportCoordinatorExcel,
  exportCoordinatorAttendancePdf,
  getCoordinatorEmailLogs,
  previewCoordinatorEventEmail,
  sendCoordinatorEventEmail
};
