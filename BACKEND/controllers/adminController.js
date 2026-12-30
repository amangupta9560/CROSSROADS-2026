// controllers/adminController.js
const path = require('path');
const mongoose = require('mongoose');
const EventTeam = require('../models/EventTeam');
const EmailLog = require('../models/EmailLog');
const FailedRegistration = require('../models/FailedRegistration');
const Admin = require('../models/Admin');
const Coordinator = require('../models/Coordinator');
const Counter = require('../models/Counter');
const SiteSetting = require('../models/SiteSetting');
const Broadcast = require('../models/Broadcast');
const jwt = require('jsonwebtoken');
const ExcelJS = require('exceljs');
const { ensureInitialAdminExists } = require('../utils/seedAdmin');
const {
  BRAND_NAME,
  FRONTEND_URL,
  IDENTITY,
  transporters,
  EVENT_DISPLAY_NAMES,
  getEventDisplay,
  getUniqueMemberEmails,
  buildTeamConfirmationEmailPayload,
  buildUnifiedAdminDispatchHtml
} = require('../utils/mailer');
const { sendPhotoUploadReminderEmails } = require('../utils/sendPhotoUploadReminderEmails');
const { sendScheduleExtensionEmails } = require('../utils/sendScheduleExtensionEmails');
const { sendProjectDetailsReminderEmails } = require('../utils/sendProjectDetailsReminderEmails');
const { buildFormattedRegistrationWorkbook } = require('../utils/excelReport');
const {
  computeDetailedMeetingStats,
  buildDetailedReportEmailHtml
} = require('../utils/registrationReportService');
const {
  DEFAULT_SLOTS_IST,
  DEFAULT_PRIMARY_TO,
  DEFAULT_CC_LIST,
  getNextScheduledSlotInfo,
  getSchedulerEnvironmentStatus,
  parseSlotMinutes,
  resolveScheduledRecipients,
  dispatchScheduledDailyReport,
  checkAndRunDueScheduledReports
} = require('../utils/reportScheduler');
const {
  TECHNICAL_EVENTS,
  REGISTRATION_STATUSES,
  asString,
  getIstTodayRange,
  buildRegistrationFilterQuery,
  queryTeamsSmart
} = require('../utils/queryBuilder');

const ensureValidObjectId = (id, res) => {
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ msg: 'Invalid record ID format' });
    return false;
  }
  return true;
};
const {
  enqueueEmail,
  enqueueBatchEmails,
  processPendingEmailQueue,
  resendEmailLogById
} = require('../utils/emailWorker');
const { deleteCloudinaryAsset } = require('../utils/cloudinaryUpload');

/**
 * Compute single-round-trip MongoDB $facet analytics pipeline
 * returning KPI overview, event-wise metrics, college-wise counts, and 7-day IST trend.
 */
const runAnalyticsFacetPipeline = async (matchStage = {}) => {
  const { start: todayStart, end: todayEnd } = getIstTodayRange();
  const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
  const sevenDaysStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);

  const pipeline = [];
  if (matchStage && Object.keys(matchStage).length > 0) {
    pipeline.push({ $match: matchStage });
  }

  pipeline.push({
    $addFields: {
      normalizedCollege: {
        $let: {
          vars: { trimmed: { $trim: { input: { $ifNull: ['$college', 'Unspecified'] } } } },
          in: { $cond: [{ $eq: ['$$trimmed', ''] }, 'Unspecified', '$$trimmed'] }
        }
      },
      effectiveSize: { $ifNull: ['$teamSize', 1] },
      effectiveStatus: { $ifNull: ['$status', 'pending'] },
      isTechnical: { $in: ['$event', TECHNICAL_EVENTS] },
      appliedDateIst: {
        $dateToString: {
          format: '%Y-%m-%d',
          date: { $add: [{ $ifNull: ['$appliedAt', '$$NOW'] }, IST_OFFSET_MS] }
        }
      }
    }
  });

  pipeline.push({
    $facet: {
      overview: [
        {
          $group: {
            _id: null,
            totalTeams: { $sum: 1 },
            totalParticipants: { $sum: '$effectiveSize' },
            todayTeams: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ['$appliedAt', todayStart] }, { $lt: ['$appliedAt', todayEnd] }] },
                  1,
                  0
                ]
              }
            },
            todayParticipants: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ['$appliedAt', todayStart] }, { $lt: ['$appliedAt', todayEnd] }] },
                  '$effectiveSize',
                  0
                ]
              }
            },
            technicalCount: { $sum: { $cond: ['$isTechnical', 1, 0] } },
            culturalCount: { $sum: { $cond: ['$isTechnical', 0, 1] } },
            pendingCount: { $sum: { $cond: [{ $eq: ['$effectiveStatus', 'pending'] }, 1, 0] } },
            verifiedCount: { $sum: { $cond: [{ $eq: ['$effectiveStatus', 'verified'] }, 1, 0] } },
            checkedInCount: { $sum: { $cond: [{ $eq: ['$effectiveStatus', 'checked-in'] }, 1, 0] } },
            rejectedCount: { $sum: { $cond: [{ $eq: ['$effectiveStatus', 'rejected'] }, 1, 0] } },
            exportedCount: { $sum: { $cond: [{ $eq: ['$exported', true] }, 1, 0] } },
            collegesSet: { $addToSet: '$normalizedCollege' }
          }
        },
        {
          $project: {
            _id: 0,
            totalTeams: 1,
            totalParticipants: 1,
            todayTeams: 1,
            todayParticipants: 1,
            technicalCount: 1,
            culturalCount: 1,
            pendingCount: 1,
            verifiedCount: 1,
            checkedInCount: 1,
            rejectedCount: 1,
            exportedCount: 1,
            totalColleges: { $size: '$collegesSet' }
          }
        }
      ],
      eventWise: [
        {
          $group: {
            _id: { $ifNull: ['$event', 'unknown'] },
            count: { $sum: 1 },
            teamsCount: { $sum: 1 },
            participants: { $sum: '$effectiveSize' },
            studentsCount: { $sum: '$effectiveSize' },
            collegesSet: { $addToSet: '$normalizedCollege' },
            soloCount: { $sum: { $cond: [{ $eq: ['$effectiveSize', 1] }, 1, 0] } },
            groupCount: { $sum: { $cond: [{ $gt: ['$effectiveSize', 1] }, 1, 0] } }
          }
        },
        {
          $project: {
            _id: 1,
            event: '$_id',
            count: 1,
            teamsCount: 1,
            participants: 1,
            studentsCount: 1,
            collegesCount: { $size: '$collegesSet' },
            soloCount: 1,
            groupCount: 1
          }
        },
        { $sort: { count: -1, studentsCount: -1 } }
      ],
      allColleges: [
        {
          $group: {
            _id: '$normalizedCollege',
            college: { $first: '$normalizedCollege' },
            count: { $sum: 1 },
            teamsCount: { $sum: 1 },
            studentsCount: { $sum: '$effectiveSize' },
            eventsSet: { $addToSet: '$event' },
            verifiedCount: {
              $sum: { $cond: [{ $in: ['$effectiveStatus', ['verified', 'checked-in']] }, 1, 0] }
            }
          }
        },
        {
          $project: {
            _id: 1,
            college: 1,
            count: 1,
            teamsCount: 1,
            studentsCount: 1,
            eventsSet: 1,
            eventsCount: { $size: '$eventsSet' },
            verifiedCount: 1
          }
        },
        { $sort: { studentsCount: -1, teamsCount: -1 } }
      ],
      trendRaw: [
        { $match: { appliedAt: { $gte: sevenDaysStart } } },
        {
          $group: {
            _id: '$appliedDateIst',
            teams: { $sum: 1 },
            students: { $sum: '$effectiveSize' }
          }
        },
        { $sort: { _id: 1 } }
      ]
    }
  });

  const [facetRes] = await EventTeam.aggregate(pipeline);
  const ov = facetRes?.overview?.[0] || {
    totalTeams: 0,
    totalParticipants: 0,
    todayTeams: 0,
    todayParticipants: 0,
    technicalCount: 0,
    culturalCount: 0,
    pendingCount: 0,
    verifiedCount: 0,
    checkedInCount: 0,
    rejectedCount: 0,
    exportedCount: 0,
    totalColleges: 0
  };

  const eventWise = (facetRes?.eventWise || []).map((ev) => ({
    ...ev,
    eventName: getEventDisplay(ev._id),
    track: TECHNICAL_EVENTS.includes(ev._id) ? 'Technical' : 'Cultural'
  }));

  const allColleges = (facetRes?.allColleges || []).map((c) => ({
    _id: c._id,
    college: c.college,
    count: c.count,
    teamsCount: c.teamsCount,
    studentsCount: c.studentsCount,
    eventsCount: c.eventsCount,
    verifiedCount: c.verifiedCount,
    events: (c.eventsSet || []).map((ev) => getEventDisplay(ev))
  }));

  // Zero-fill trailing 7 IST calendar days cleanly for smooth sparklines/bar charts
  const trendMap = new Map((facetRes?.trendRaw || []).map((d) => [d._id, d]));
  const dailyTrend = [];
  for (let i = 6; i >= 0; i--) {
    const dayDate = new Date(todayStart.getTime() - i * 24 * 60 * 60 * 1000 + IST_OFFSET_MS);
    const isoDate = dayDate.toISOString().slice(0, 10);
    const label = dayDate.toLocaleDateString('en-IN', {
      timeZone: 'UTC',
      day: '2-digit',
      month: 'short'
    });
    const entry = trendMap.get(isoDate);
    dailyTrend.push({
      date: isoDate,
      label,
      teams: entry ? entry.teams : 0,
      students: entry ? entry.students : 0
    });
  }

  return {
    total: ov.totalTeams,
    totalTeams: ov.totalTeams,
    totalParticipants: ov.totalParticipants,
    totalStudents: ov.totalParticipants,
    totalColleges: ov.totalColleges,
    today: ov.todayTeams,
    todayParticipants: ov.todayParticipants,
    technicalCount: ov.technicalCount,
    culturalCount: ov.culturalCount,
    statusBreakdown: {
      pending: ov.pendingCount,
      verified: ov.verifiedCount,
      checkedIn: ov.checkedInCount,
      rejected: ov.rejectedCount,
      exported: ov.exportedCount
    },
    eventWise,
    collegeWise: allColleges.slice(0, 8),
    allColleges,
    dailyTrend
  };
};

/**
 * Compute detailed executive aggregations over a pre-fetched team slice (shared with report & Excel builders).
 */
const computeAggregations = (teams) =>
  computeDetailedMeetingStats(teams, { includeAllCatalogEvents: true });

const parseEmailList = (input) => {
  if (!input) return [];
  const rawList = Array.isArray(input) ? input : String(input).split(/[,;\n]+/);
  const seen = new Set();
  const valid = [];
  for (const item of rawList) {
    const email = String(item || '').trim();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !seen.has(email.toLowerCase())) {
      seen.add(email.toLowerCase());
      valid.push(email);
    }
  }
  return valid;
};

// Admin Login (authenticates against seeded Admin credentials in MongoDB with persisted lockout)
const login = async (req, res) => {
  try {
    const { email, username, password } = req.body || {};
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      return res.status(500).json({ msg: 'Authentication configuration missing on server' });
    }

    const rawEmail = typeof email === 'string' ? email : typeof username === 'string' ? username : '';
    const inputEmail = rawEmail.trim().toLowerCase();
    if (!inputEmail || typeof password !== 'string' || !password) {
      return res.status(400).json({ msg: 'Email and password are required' });
    }

    let admin = await Admin.findOne({ email: inputEmail, isActive: true }).select('+passwordHash');

    // Auto-seed initial admin from env vars only if Admin collection is completely empty
    if (!admin) {
      await ensureInitialAdminExists();
      admin = await Admin.findOne({ email: inputEmail, isActive: true }).select('+passwordHash');
    }

    if (admin?.lockUntil && admin.lockUntil > new Date()) {
      const waitMins = Math.max(1, Math.ceil((admin.lockUntil.getTime() - Date.now()) / 60000));
      return res.status(423).json({
        msg: `Account temporarily locked due to repeated failed attempts. Retry in ${waitMins} minute(s).`
      });
    }

    if (!admin || !admin.verifyPassword(password)) {
      if (admin) {
        admin.failedLoginAttempts = (admin.failedLoginAttempts || 0) + 1;
        if (admin.failedLoginAttempts >= 5) {
          admin.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
        }
        await admin.save();
      }
      return res.status(401).json({ msg: 'Invalid credentials' });
    }

    admin.failedLoginAttempts = 0;
    admin.lockUntil = null;
    admin.lastLoginAt = new Date();
    await admin.save();

    const token = jwt.sign(
      { id: admin._id, role: admin.role || 'admin', email: admin.email, username: admin.email },
      jwtSecret,
      { algorithm: 'HS256', expiresIn: '8h' }
    );

    return res.json({
      token,
      username: admin.email,
      email: admin.email,
      name: admin.name,
      role: admin.role
    });
  } catch (err) {
    console.error('Admin login error:', err);
    return res.status(500).json({ msg: 'Authentication failed' });
  }
};

// Return SMTP Pool Status (Round Robin Accounts)
const getSmtpStatus = (req, res) => {
  const pool = transporters.map((t, idx) => ({
    id: idx + 1,
    name: t.name,
    user: t.user,
    configured: !!t.user
  }));
  res.json({ pool, totalActive: pool.length });
};

// Real-Time Dashboard Stats via single MongoDB $facet pipeline (serves /stats & /analytics)
const getAnalytics = async (req, res) => {
  try {
    const summary = await runAnalyticsFacetPipeline({});
    res.json(summary);
  } catch (err) {
    console.error('Analytics $facet error:', err);
    res.status(500).json({ msg: 'Server error fetching analytics' });
  }
};
const getDashboardStats = getAnalytics;

// Advanced Filter Insights via single MongoDB $facet + filtered teams
const getAdvancedInsights = async (req, res) => {
  try {
    const matchQuery = buildRegistrationFilterQuery(req.query);
    const [summary, { teams, usedTextIndex }] = await Promise.all([
      runAnalyticsFacetPipeline(matchQuery),
      queryTeamsSmart(EventTeam, req.query, { lean: true })
    ]);
    res.json({
      ...summary,
      teams,
      usedTextIndex
    });
  } catch (err) {
    console.error('Advanced insights error:', err);
    res.status(500).json({ msg: 'Error computing advanced insights' });
  }
};

// Fetch filtered registrations using full-text $text index + regex fallback (/teams & /registrations)
const getTeams = async (req, res) => {
  try {
    const { teams, usedTextIndex } = await queryTeamsSmart(EventTeam, req.query, { lean: false });
    res.json({ teams, total: teams.length, usedTextIndex });
  } catch (err) {
    console.error('Error fetching teams:', err);
    res.status(500).json({ msg: 'Error fetching teams' });
  }
};
const getAllRegistrations = getTeams;

// Get single team details
const getTeamById = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const team = await EventTeam.findById(req.params.id);
    if (!team) return res.status(404).json({ msg: 'Team not found' });
    res.json(team);
  } catch (err) {
    console.error('getTeamById error:', err);
    res.status(500).json({ msg: 'Error retrieving team record' });
  }
};

// Update team details (strictly sanitized fields only)
const updateTeam = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const body = req.body || {};
    const updates = {};

    if (typeof body.teamName === 'string' && body.teamName.trim()) {
      updates.teamName = body.teamName.trim().slice(0, 120);
    }
    if (typeof body.college === 'string' && body.college.trim()) {
      updates.college = body.college.trim().slice(0, 180);
    }
    if (typeof body.branch === 'string' && body.branch.trim()) {
      updates.branch = body.branch.trim().slice(0, 120);
    }
    if (typeof body.year === 'string' && body.year.trim()) {
      updates.year = body.year.trim().slice(0, 40);
    }
    if (typeof body.event === 'string' && Object.prototype.hasOwnProperty.call(EVENT_DISPLAY_NAMES, body.event)) {
      updates.event = body.event;
    }
    if (body.teamSize !== undefined) {
      const sz = Number(body.teamSize);
      if (Number.isInteger(sz) && sz >= 1 && sz <= 8) {
        updates.teamSize = sz;
      }
    }
    if (typeof body.exported === 'boolean') {
      updates.exported = body.exported;
    }
    if (typeof body.adminNotes === 'string') {
      updates.adminNotes = body.adminNotes.trim().slice(0, 1000);
    }
    if (body.leader && typeof body.leader === 'object' && !Array.isArray(body.leader)) {
      updates['leader.name'] = asString(body.leader.name).slice(0, 120);
      updates['leader.email'] = asString(body.leader.email).toLowerCase().slice(0, 180);
      updates['leader.mobile'] = asString(body.leader.mobile).slice(0, 20);
      updates['leader.whatsapp'] = asString(body.leader.whatsapp).slice(0, 20);
      if (typeof body.leader.photo === 'string') {
        updates['leader.photo'] = body.leader.photo.trim().slice(0, 500);
      }
      if (typeof body.leader.photoPublicId === 'string') {
        updates['leader.photoPublicId'] = body.leader.photoPublicId.trim().slice(0, 240);
      }
    }
    if (Array.isArray(body.members)) {
      const existingTeam = await EventTeam.findById(req.params.id).select('members').lean();
      const existingById = new Map(
        (existingTeam?.members || []).map((em) => [em.memberId || String(em._id || ''), em])
      );
      updates.members = body.members.slice(0, 7).map((m, idx) => {
        const key = m?.memberId || String(m?._id || '');
        const prev = (key && existingById.get(key)) || existingTeam?.members?.[idx] || {};
        return {
          memberId: asString(m?.memberId) || prev.memberId || '',
          name: asString(m?.name).slice(0, 120),
          email: asString(m?.email).toLowerCase().slice(0, 180),
          mobile: asString(m?.mobile).slice(0, 20),
          college: asString(m?.college || prev.college).slice(0, 180),
          course: asString(m?.course || prev.course).slice(0, 80),
          year: asString(m?.year || prev.year).slice(0, 40),
          photo: typeof m?.photo === 'string' ? m.photo.trim().slice(0, 500) : (prev.photo || ''),
          photoPublicId:
            typeof m?.photoPublicId === 'string'
              ? m.photoPublicId.trim().slice(0, 240)
              : (prev.photoPublicId || '')
        };
      });
    }
    if (body.projectDetails && typeof body.projectDetails === 'object' && !Array.isArray(body.projectDetails)) {
      const p = body.projectDetails;
      const now = new Date();
      if (typeof p.title === 'string') updates['projectDetails.title'] = p.title.trim().slice(0, 150);
      if (typeof p.description === 'string') updates['projectDetails.description'] = p.description.trim().slice(0, 2000);
      if (typeof p.domain === 'string') updates['projectDetails.domain'] = p.domain.trim().slice(0, 100);
      if (typeof p.githubUrl === 'string') updates['projectDetails.githubUrl'] = p.githubUrl.trim().slice(0, 500);
      if (typeof p.liveUrl === 'string') updates['projectDetails.liveUrl'] = p.liveUrl.trim().slice(0, 500);
      if (typeof p.pptOrDemoUrl === 'string') updates['projectDetails.pptOrDemoUrl'] = p.pptOrDemoUrl.trim().slice(0, 500);
      updates['projectDetails.updatedAt'] = now;
    }
    if (typeof body.status === 'string' && REGISTRATION_STATUSES.includes(body.status)) {
      updates.status = body.status;
      updates.statusUpdatedAt = new Date();
    }

    const updated = await EventTeam.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ msg: 'Team not found' });
    res.json({ msg: 'Team updated successfully', team: updated });
  } catch (err) {
    console.error('updateTeam error:', err);
    res.status(500).json({ msg: 'Failed to update team record' });
  }
};

// Dedicated Registration Status Update (Pending / Verified / Checked-In / Rejected)
const updateRegistrationStatus = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const { status, adminNotes } = req.body || {};
    if (!REGISTRATION_STATUSES.includes(status)) {
      return res.status(400).json({
        msg: `Invalid status. Allowed values: ${REGISTRATION_STATUSES.join(', ')}`
      });
    }

    const updateFields = { status, statusUpdatedAt: new Date() };
    if (typeof adminNotes === 'string') updateFields.adminNotes = adminNotes.trim().slice(0, 1000);

    const updated = await EventTeam.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ msg: 'Registration not found' });

    if (status === 'rejected') {
      await require('../models/EventAttendanceSnapshot').updateMany(
        { eventId: updated.event, snapshotStatus: 'active' },
        {
          $set: {
            snapshotStatus: 'superseded',
            supersededAt: new Date(),
            supersededReason: `Registration ${updated.teamId} marked rejected`
          }
        }
      ).catch(() => {});
    }

    res.json({
      success: true,
      msg: `Team ${updated.teamId} status updated to "${status}"`,
      team: updated
    });
  } catch (err) {
    console.error('Status update error:', err);
    res.status(500).json({ msg: 'Failed to update registration status' });
  }
};

// Delete team
const deleteTeam = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const deleted = await EventTeam.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ msg: 'Team not found' });

    const photoIds = [
      deleted.leader?.photoPublicId,
      ...(Array.isArray(deleted.members) ? deleted.members.map((m) => m?.photoPublicId) : [])
    ].filter(Boolean);

    await Promise.all([
      require('../models/RSVPRecord').deleteOne({ registrationId: deleted._id }),
      require('../models/TeamModificationLog').deleteMany({ registrationId: deleted._id }),
      require('../models/RSVPDeliveryLog').deleteMany({ registrationId: deleted._id }),
      require('../models/RSVPVerificationLog').deleteMany({ registrationId: deleted._id }),
      require('../models/EmailLog').deleteMany({ $or: [{ teamRef: deleted._id }, { teamId: deleted.teamId }] }),
      require('../models/RSVPCampaign').updateMany(
        { selectedRegistrationIds: deleted._id },
        { $pull: { selectedRegistrationIds: deleted._id } }
      ),
      require('../models/Announcement').updateMany(
        { registrationIds: deleted._id },
        { $pull: { registrationIds: deleted._id } }
      ),
      require('../models/StudentAccount').updateMany(
        { authorizedRegistrationIds: deleted._id },
        { $pull: { authorizedRegistrationIds: deleted._id } }
      ),
      require('../models/EventAttendanceSnapshot').updateMany(
        { eventId: deleted.event, snapshotStatus: 'active' },
        {
          $set: {
            snapshotStatus: 'superseded',
            supersededAt: new Date(),
            supersededReason: `Registration ${deleted.teamId} deleted by Admin`
          }
        }
      ),
      ...photoIds.map((pid) => deleteCloudinaryAsset(pid).catch(() => {}))
    ]).catch(() => {});

    res.json({ msg: 'Team deleted successfully' });
  } catch (err) {
    console.error('deleteTeam error:', err);
    res.status(500).json({ msg: 'Failed to delete team record' });
  }
};

// Resend confirmation email to team (TO: leader, CC: all members) via EmailLog + Round Robin
const resendConfirmationEmail = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const team = await EventTeam.findById(req.params.id);
    if (!team) return res.status(404).json({ msg: 'Team not found' });

    const payload = buildTeamConfirmationEmailPayload(team, true);
    const result = await enqueueEmail(payload, { sendImmediately: true, isManual: true });

    if (!result.success) {
      return res.status(502).json({
        msg: `Email queued/failed (${result.error}). Logged in Email Queue & Logs for retry.`,
        logId: result.log?._id
      });
    }

    res.json({
      success: true,
      msg: `Confirmation email dispatched to Leader (${payload.leaderEmail})${payload.ccCount > 0 ? ` with ${payload.ccCount} member(s) in CC` : ''} via Round Robin (${result.sentVia})`,
      leaderEmail: payload.leaderEmail,
      ccCount: payload.ccCount,
      ccList: payload.ccList,
      sentVia: result.sentVia,
      logId: result.log?._id
    });
  } catch (err) {
    console.error('Resend email error:', err);
    res.status(500).json({ msg: 'Failed to send confirmation email' });
  }
};

// Send bulk confirmation emails through EmailLog + Round Robin SMTP pool
const sendBulkConfirmations = async (req, res) => {
  try {
    const { teamIds = [], filter = {} } = req.body;

    const query = Array.isArray(teamIds) && teamIds.length > 0
      ? { _id: { $in: teamIds } }
      : buildRegistrationFilterQuery(filter);

    const targetTeams = await EventTeam.find(query);
    if (targetTeams.length === 0) {
      return res.status(404).json({ msg: 'No teams match the criteria for sending confirmations' });
    }

    const emailPayloads = [];
    for (const team of targetTeams) {
      try {
        emailPayloads.push(buildTeamConfirmationEmailPayload(team, true));
      } catch {
        // Skip invalid missing leader emails
      }
    }

    const batchResult = await enqueueBatchEmails(emailPayloads);

    res.json({
      success: true,
      msg: `Bulk confirmations logged! Sent immediately: ${batchResult.sent}, Queued for worker: ${batchResult.remainingQueued}, Failed: ${batchResult.failed} (Pool: ${batchResult.usedAccounts.join(', ') || 'Round Robin'}).`,
      sentCount: batchResult.sent,
      failedCount: batchResult.failed,
      remainingQueued: batchResult.remainingQueued,
      totalTeams: targetTeams.length,
      usedAccounts: batchResult.usedAccounts
    });
  } catch (err) {
    console.error('Bulk confirmation error:', err);
    res.status(500).json({ msg: 'Failed to dispatch bulk confirmation emails' });
  }
};

// Send profile photo upload reminder emails to existing Team Leaders (TO: Leader)
const sendPhotoUploadReminders = async (req, res) => {
  try {
    const {
      teamIds = [],
      teamId = '',
      filter = {},
      onlyMissingPhotos = true,
      force = false,
      dryRun = false
    } = req.body || {};

    const summary = await sendPhotoUploadReminderEmails({
      teamIds,
      teamId,
      filter,
      onlyMissingPhotos: Boolean(onlyMissingPhotos),
      force: Boolean(force),
      dryRun: Boolean(dryRun),
      useQueue: !dryRun
    });

    if (summary.totalMatched === 0) {
      return res.status(404).json({ msg: 'No teams match the criteria for sending photo reminders' });
    }

    res.json({
      success: true,
      msg: dryRun
        ? `Dry run complete! Eligible teams: ${summary.eligibleCount} / ${summary.totalMatched} (Skipped: ${summary.skippedCount}).`
        : `Photo upload reminders processed! Sent immediately: ${summary.sentCount}, Queued for worker: ${summary.remainingQueued}, Skipped: ${summary.skippedCount}, Failed: ${summary.failedCount}.`,
      ...summary
    });
  } catch (err) {
    console.error('Photo reminder dispatch error:', err);
    res.status(500).json({ msg: 'Failed to dispatch profile photo reminder emails' });
  }
};

// Send registration extension (10 Feb 2027) & event reschedule (26-27 Feb 2027) notice (TO: Leader, CC: Members)
const sendScheduleExtensionNotices = async (req, res) => {
  try {
    const {
      teamIds = [],
      teamId = '',
      filter = {},
      force = false,
      dryRun = false
    } = req.body || {};

    const summary = await sendScheduleExtensionEmails({
      teamIds,
      teamId,
      filter,
      force: Boolean(force),
      dryRun: Boolean(dryRun),
      useQueue: !dryRun
    });

    if (summary.totalMatched === 0) {
      return res.status(404).json({ msg: 'No teams match the criteria for sending schedule extension notices' });
    }

    res.json({
      success: true,
      msg: dryRun
        ? `Dry run complete! Eligible teams: ${summary.eligibleCount} / ${summary.totalMatched} (Skipped: ${summary.skippedCount}).`
        : `Schedule extension notices processed! Sent immediately: ${summary.sentCount}, Queued for worker: ${summary.remainingQueued}, Skipped: ${summary.skippedCount}, Failed: ${summary.failedCount}.`,
      ...summary
    });
  } catch (err) {
    console.error('Schedule extension dispatch error:', err);
    res.status(500).json({ msg: 'Failed to dispatch schedule extension notices' });
  }
};

// Send Project Exhibition submission reminder emails (TO: Leader, CC: Members)
const sendProjectDetailsReminders = async (req, res) => {
  try {
    const {
      teamIds = [],
      teamId = '',
      filter = {},
      onlyPendingProjects = true,
      force = false,
      dryRun = false
    } = req.body || {};

    const summary = await sendProjectDetailsReminderEmails({
      teamIds,
      teamId,
      filter,
      onlyPendingProjects: Boolean(onlyPendingProjects),
      force: Boolean(force),
      dryRun: Boolean(dryRun),
      useQueue: !dryRun
    });

    if (summary.totalMatched === 0) {
      return res.status(404).json({ msg: 'No Project Exhibition teams match the criteria' });
    }

    res.json({
      success: true,
      msg: dryRun
        ? `Dry run complete! Eligible Project Exhibition teams: ${summary.eligibleCount} / ${summary.totalMatched} (Skipped: ${summary.skippedCount}).`
        : `Project Exhibition reminders processed! Sent immediately: ${summary.sentCount}, Queued for worker: ${summary.remainingQueued}, Skipped: ${summary.skippedCount}, Failed: ${summary.failedCount}.`,
      ...summary
    });
  } catch (err) {
    console.error('Project details reminder dispatch error:', err);
    res.status(500).json({ msg: 'Failed to dispatch Project Exhibition reminder emails' });
  }
};

// Filter-wise Formatted In-Memory Excel Export (RowSpan + ColSpan, Navy/Gold, Auto-Fit)
const exportExcel = async (req, res) => {
  try {
    const { teams } = await queryTeamsSmart(EventTeam, req.query, { lean: true });

    if (teams.length === 0) {
      return res.status(404).json({ msg: 'No teams match the export filters' });
    }

    const { event, track, specificCollege, markExported } = req.query;
    const scopeLabel = specificCollege && specificCollege !== 'all'
      ? specificCollege
      : event && event !== 'all'
        ? getEventDisplay(event)
        : track && track !== 'all'
          ? `${track.toUpperCase()} Track`
          : 'All Events & Colleges';

    const workbook = await buildFormattedRegistrationWorkbook(teams, scopeLabel);

    if (markExported === 'true' || markExported === true) {
      const ids = teams.map((t) => t._id);
      await EventTeam.updateMany({ _id: { $in: ids } }, { $set: { exported: true } });
    }

    const slug = (event && event !== 'all' ? event : track && track !== 'all' ? track : 'All')
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `CROSSROADS_2k27_${slug}_${new Date().toISOString().split('T')[0]}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ msg: 'Excel export failed' });
  }
};

// Filter-wise Excel Upload (Bulk Import with extension + binary signature verification)
const uploadExcel = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer?.length) {
      return res.status(400).json({ msg: 'Please select an Excel (.xlsx) file to upload' });
    }

    const ext = path.extname(String(req.file.originalname || '')).toLowerCase();
    const headerHex = req.file.buffer.subarray(0, 4).toString('hex');
    if (ext !== '.xlsx' || headerHex !== '504b0304') {
      return res.status(400).json({
        msg: 'Invalid workbook binary signature. Please upload a standard .xlsx spreadsheet file.'
      });
    }

    const { targetEvent, defaultCollege } = req.body || {};
    const safeTargetEvent =
      typeof targetEvent === 'string' && Object.prototype.hasOwnProperty.call(EVENT_DISPLAY_NAMES, targetEvent)
        ? targetEvent
        : '';
    const safeDefaultCollege = typeof defaultCollege === 'string' ? defaultCollege.trim().slice(0, 180) : '';

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return res.status(400).json({ msg: 'The uploaded Excel file contains no worksheets' });
    }
    if (worksheet.rowCount > 5000) {
      return res.status(400).json({ msg: 'Excel file exceeds the maximum limit of 5000 rows per upload' });
    }

    let headerRowIndex = -1;
    let colMap = {};

    worksheet.eachRow((row, rowNumber) => {
      if (headerRowIndex !== -1) return;
      const values = row.values;
      if (!Array.isArray(values)) return;

      const rowStr = values.map((v) => String(v || '').toLowerCase().trim());
      const hasLeader = rowStr.some((v) => v.includes('leader') || v.includes('name') || v.includes('student'));
      const hasEmailOrContact = rowStr.some((v) => v.includes('email') || v.includes('mobile') || v.includes('phone'));

      if (hasLeader && hasEmailOrContact) {
        headerRowIndex = rowNumber;
        values.forEach((headerVal, colIdx) => {
          if (!headerVal) return;
          const h = String(headerVal).toLowerCase().trim().replace(/[^a-z0-9]/g, '');
          colMap[colIdx] = h;
        });
      }
    });

    if (headerRowIndex === -1) {
      headerRowIndex = 1;
      const firstRow = worksheet.getRow(1);
      firstRow.values.forEach((headerVal, colIdx) => {
        if (!headerVal) return;
        const h = String(headerVal).toLowerCase().trim().replace(/[^a-z0-9]/g, '');
        colMap[colIdx] = h;
      });
    }

    const getColVal = (row, keywords) => {
      for (const [colIdx, header] of Object.entries(colMap)) {
        if (keywords.some((k) => header.includes(k))) {
          const val = row.getCell(Number(colIdx)).value;
          if (val === null || val === undefined) return '';
          if (typeof val === 'object' && val.text) return String(val.text).trim();
          if (typeof val === 'object' && val.result) return String(val.result).trim();
          return String(val).trim();
        }
      }
      return '';
    };

    const currentYear = 2027;
    const rowsToProcess = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber <= headerRowIndex) return;

      const teamName = getColVal(row, ['teamname', 'team']) || getColVal(row, ['leadername', 'leader', 'name']) || `Team-${rowNumber}`;
      const leaderName = getColVal(row, ['leadername', 'leader', 'fullname', 'name']);
      const leaderEmail = getColVal(row, ['leaderemail', 'email', 'emailid', 'mail']);
      const leaderMobile = getColVal(row, ['leadermobile', 'mobile', 'phone', 'contact', 'whatsapp']) || '9999999999';
      const leaderWhatsapp = getColVal(row, ['whatsapp']) || leaderMobile;
      const college = getColVal(row, ['college', 'institution', 'collegename']) || safeDefaultCollege || 'HIET Ghaziabad';
      const branch = getColVal(row, ['branch', 'department', 'dept', 'course']) || 'CSE';
      const year = getColVal(row, ['year', 'academicyear']) || '3rd Year';
      const rawEvent = getColVal(row, ['event', 'eventname', 'competition']);
      const teamIdRaw = getColVal(row, ['teamid', 'studentid', 'id']);
      const rawTeamSize = getColVal(row, ['teamsize', 'size', 'memberscount']);

      const members = [];
      const leaderLocalPart = (leaderEmail || 'member').split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '') || 'member';
      for (let m = 1; m <= 7; m++) {
        const mName = getColVal(row, [`member${m}name`, `member${m}`, `participant${m}`]);
        const mEmail = getColVal(row, [`member${m}email`]) || `${leaderLocalPart}.${rowNumber}.${m}@crossroads.internal`;
        const mMobile = getColVal(row, [`member${m}mobile`, `member${m}phone`]);
        if (mName && mName.toLowerCase() !== leaderName?.toLowerCase()) {
          members.push({ name: mName, email: mEmail, mobile: mMobile });
        }
      }

      if (leaderName || leaderEmail) {
        rowsToProcess.push({
          rowNumber,
          teamIdRaw,
          teamName,
          leaderName: leaderName || 'Leader',
          leaderEmail: leaderEmail || `student.${rowNumber}@crossroads.internal`,
          leaderMobile,
          leaderWhatsapp,
          college,
          branch,
          year,
          rawEvent,
          rawTeamSize,
          members
        });
      }
    });

    if (rowsToProcess.length === 0) {
      return res.status(400).json({ msg: 'No participant records found in the sheet. Please ensure headers and rows are filled.' });
    }

    let importedCount = 0;
    let skippedCount = 0;
    const errors = [];

    for (const r of rowsToProcess) {
      try {
        let eventKey = safeTargetEvent;
        if (!eventKey && r.rawEvent) {
          const cleanEv = r.rawEvent.toLowerCase().trim().replace(/\s+/g, '-');
          if (cleanEv.includes('nukkad') || cleanEv.includes('nukad')) {
            eventKey = 'nukkad-natak';
          } else if (cleanEv.includes('group-dance') || cleanEv.includes('cultural')) {
            eventKey = 'cultural-events';
          } else if (cleanEv.includes('solo') || cleanEv.includes('dance')) {
            eventKey = 'dance-competition';
          } else if (cleanEv.includes('short-film') || cleanEv.includes('reel')) {
            eventKey = 'short-film-maker';
          } else if (cleanEv.includes('coding') || cleanEv.includes('code-puzzle')) {
            eventKey = 'code-puzzle';
          } else if (cleanEv.includes('robot') || cleanEv.includes('robo')) {
            eventKey = 'robo-race';
          } else if (cleanEv.includes('poster')) {
            eventKey = 'technical-poster';
          } else if (cleanEv.includes('online-game') || cleanEv.includes('esport') || cleanEv.includes('gaming')) {
            eventKey = 'online-game';
          } else if (cleanEv.includes('rock') || cleanEv.includes('band') || cleanEv.includes('musical')) {
            eventKey = 'rock-band';
          } else if (cleanEv.includes('youth') || cleanEv.includes('parliament')) {
            eventKey = 'youth-parliament';
          } else if (cleanEv.includes('ad-mad') || cleanEv.includes('admad')) {
            eventKey = 'ad-mad-show';
          } else if (cleanEv.includes('fashion')) {
            eventKey = 'fashion-show';
          } else {
            const matched = Object.keys(EVENT_DISPLAY_NAMES).find(
              (k) => cleanEv.includes(k) || k.includes(cleanEv)
            );
            eventKey = matched || 'project-exhibition';
          }
        }
        if (!eventKey) eventKey = 'project-exhibition';

        let existingTeam = null;
        if (r.teamIdRaw) {
          existingTeam = await EventTeam.findOne({ teamId: r.teamIdRaw });
        }
        if (!existingTeam && r.leaderEmail) {
          existingTeam = await EventTeam.findOne({ 'leader.email': r.leaderEmail, event: eventKey });
        }

        if (existingTeam) {
          existingTeam.teamName = r.teamName || existingTeam.teamName;
          existingTeam.college = r.college || existingTeam.college;
          existingTeam.branch = r.branch || existingTeam.branch;
          existingTeam.year = r.year || existingTeam.year;
          await existingTeam.save();
          skippedCount++;
          continue;
        }

        let teamId = r.teamIdRaw;
        if (!teamId) {
          const counter = await Counter.findByIdAndUpdate(
            `event_${currentYear}`,
            { $inc: { seq: 1 } },
            { new: true, upsert: true }
          );
          const serial = String(counter.seq).padStart(3, '0');
          teamId = `HIET/CR/${currentYear}/${serial}`;
        }

        const teamSize = parseInt(r.rawTeamSize, 10) || (r.members.length + 1) || 1;

        await EventTeam.create({
          teamId,
          teamName: r.teamName,
          leader: {
            name: r.leaderName,
            email: r.leaderEmail,
            mobile: r.leaderMobile,
            whatsapp: r.leaderWhatsapp
          },
          college: r.college,
          branch: r.branch,
          year: r.year,
          event: eventKey,
          teamSize,
          members: r.members,
          status: 'verified',
          appliedAt: new Date(),
          exported: false
        });

        importedCount++;
      } catch (err) {
        errors.push(`Row ${r.rowNumber}: ${err.message}`);
      }
    }

    res.json({
      success: true,
      msg: `Excel Upload Successful! Imported ${importedCount} teams, updated ${skippedCount} existing records.`,
      importedCount,
      skippedCount,
      totalRows: rowsToProcess.length,
      errors: errors.slice(0, 5)
    });
  } catch (err) {
    console.error('Excel upload error:', err);
    res.status(500).json({ msg: 'Failed to process Excel upload' });
  }
};

// Conditional Email Sender via EmailLog + Round Robin (TO: leader, CC: all team members in unified format)
const sendConditionalEmail = async (req, res) => {
  try {
    const {
      filter = {},
      subject,
      headline,
      message,
      ctaText,
      ctaLink,
      urgency = 'normal',
      previewOnly = false
    } = req.body;

    const query = buildRegistrationFilterQuery(filter);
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

    if (previewOnly) {
      return res.json({
        totalMatchedTeams: validTeams.length,
        totalRecipients: uniqueRecipientSet.size,
        sampleRecipients: validTeams.slice(0, 6).map((t) => ({
          name: t.leader.name,
          email: t.leader.email.trim(),
          ccCount: getUniqueMemberEmails(t).length,
          teamName: t.teamName,
          teamId: t.teamId,
          eventDisplay: getEventDisplay(t.event)
        }))
      });
    }

    if (validTeams.length === 0) {
      return res.status(400).json({ msg: 'No recipients match the specified conditions' });
    }

    if (!subject || !message) {
      return res.status(400).json({ msg: 'Subject and message are required' });
    }

    let accentColor = '#c88c32';
    let badgeText = 'OFFICIAL COMMUNICATION';
    if (urgency === 'urgent') {
      accentColor = '#DC2626';
      badgeText = 'URGENT NOTIFICATION';
    } else if (urgency === 'important') {
      accentColor = '#D97706';
      badgeText = 'IMPORTANT UPDATE';
    }

    const payloads = validTeams.map((team) => {
      const leaderEmail = team.leader.email.trim();
      const ccMembers = getUniqueMemberEmails(team);
      const formattedHtml = buildUnifiedAdminDispatchHtml(team, {
        headline: headline || `${BRAND_NAME} — Important Update`,
        message,
        badgeText,
        accentColor,
        ctaText,
        ctaLink
      });

      return {
        category: 'conditional_email',
        to: [leaderEmail],
        cc: ccMembers,
        subject,
        html: formattedHtml,
        teamId: team.teamId,
        teamRef: team._id,
        event: team.event
      };
    });

    const batchResult = await enqueueBatchEmails(payloads);

    res.json({
      success: true,
      msg: `Conditional emails logged for ${validTeams.length} team(s) (${uniqueRecipientSet.size} total participants incl. CC)! Sent: ${batchResult.sent}, Queued: ${batchResult.remainingQueued}, Failed: ${batchResult.failed}.`,
      sentCount: batchResult.sent,
      failedCount: batchResult.failed,
      remainingQueued: batchResult.remainingQueued,
      totalMatchedTeams: validTeams.length,
      totalRecipients: uniqueRecipientSet.size
    });
  } catch (err) {
    console.error('Conditional email error:', err);
    res.status(500).json({ msg: 'Failed to send conditional emails' });
  }
};

// Centralized Broadcast System via EmailLog Queue & Round Robin (TO: leader, CC: all members in unified format)
const sendBroadcast = async (req, res) => {
  try {
    const {
      title,
      message,
      target = 'all',
      targetCollege = 'all',
      channel = 'email',
      urgency = 'normal',
      showOnWebsite = false
    } = req.body;

    if (!title || !message) {
      return res.status(400).json({ msg: 'Broadcast title and message are required' });
    }

    let recipientsCount = 0;
    let queueStats = { sent: 0, remainingQueued: 0, failed: 0 };

    if (channel === 'email' || channel === 'both') {
      const filterInput = {};
      if (target && target !== 'all') {
        if (target === 'technical' || target === 'cultural') filterInput.track = target;
        else if (target !== 'college') filterInput.event = target;
      }
      if (targetCollege && targetCollege !== 'all') {
        filterInput.specificCollege = targetCollege;
      }

      const query = buildRegistrationFilterQuery(filterInput);
      const teams = await EventTeam.find(query).lean();

      const validTeams = teams.filter((t) => Boolean(t.leader?.email?.trim()));
      const uniqueEmails = new Set();
      validTeams.forEach((t) => {
        uniqueEmails.add(t.leader.email.trim().toLowerCase());
        getUniqueMemberEmails(t).forEach((em) => uniqueEmails.add(em.toLowerCase()));
      });
      recipientsCount = uniqueEmails.size;

      if (validTeams.length > 0) {
        let accentColor = '#c88c32';
        let badgeText = 'OFFICIAL FEST BROADCAST';
        if (urgency === 'urgent') {
          accentColor = '#DC2626';
          badgeText = 'URGENT FEST BROADCAST';
        } else if (urgency === 'important') {
          accentColor = '#D97706';
          badgeText = 'IMPORTANT FEST BROADCAST';
        }

        const payloads = validTeams.map((team) => {
          const leaderEmail = team.leader.email.trim();
          const ccMembers = getUniqueMemberEmails(team);
          const htmlDoc = buildUnifiedAdminDispatchHtml(team, {
            headline: title,
            message,
            badgeText,
            accentColor,
            ctaText: `Open ${BRAND_NAME} Portal`,
            ctaLink: `${FRONTEND_URL}/events`
          });

          return {
            category: 'broadcast',
            to: [leaderEmail],
            cc: ccMembers,
            subject: `[BROADCAST] ${title}`,
            html: htmlDoc,
            teamId: team.teamId,
            teamRef: team._id,
            event: team.event
          };
        });

        queueStats = await enqueueBatchEmails(payloads);
      }
    }

    if (showOnWebsite || channel === 'website_banner' || channel === 'both') {
      const settings = await SiteSetting.getSettings();
      settings.broadcastBanner = {
        enabled: true,
        text: title + ': ' + message.substring(0, 160) + (message.length > 160 ? '...' : ''),
        link: '/events',
        level: urgency === 'urgent' ? 'urgent' : urgency === 'important' ? 'warning' : 'info'
      };
      await settings.save();
      SiteSetting.invalidateCache();
    }

    const broadcastRecord = await Broadcast.create({
      title,
      message,
      target,
      targetCollege,
      channel,
      urgency,
      showOnWebsite: showOnWebsite || channel === 'website_banner' || channel === 'both',
      recipientsCount,
      createdBy: req.user?.username || 'Admin'
    });

    res.json({
      success: true,
      msg: `Broadcast logged for ${recipientsCount} participant(s) (Leader TO + Members CC)! Sent immediately: ${queueStats.sent}, Queued: ${queueStats.remainingQueued}, Failed: ${queueStats.failed}.`,
      broadcast: broadcastRecord,
      queueStats
    });
  } catch (err) {
    console.error('Broadcast error:', err);
    res.status(500).json({ msg: 'Broadcast publication failed' });
  }
};

// Get broadcast history
const getBroadcasts = async (req, res) => {
  try {
    const broadcasts = await Broadcast.find().sort({ createdAt: -1 }).limit(30);
    res.json(broadcasts);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// Delete broadcast
const deleteBroadcast = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    await Broadcast.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Broadcast deleted' });
  } catch (err) {
    console.error('deleteBroadcast error:', err);
    res.status(500).json({ msg: 'Failed to delete broadcast' });
  }
};

// Website Controls & Settings
const getSettings = async (req, res) => {
  try {
    const settings = await SiteSetting.getSettings();
    res.json(settings);
  } catch (err) {
    console.error('getSettings error:', err);
    res.status(500).json({ msg: 'Failed to load settings' });
  }
};

const updateSettings = async (req, res) => {
  try {
    const settings = await SiteSetting.getSettings();
    const {
      registrationOpen,
      closedMessage,
      eventStatus,
      broadcastBanner,
      authorityContacts,
      dailyReportSchedule
    } = req.body || {};

    if (typeof registrationOpen === 'boolean') settings.registrationOpen = registrationOpen;
    if (typeof closedMessage === 'string') settings.closedMessage = closedMessage.trim().slice(0, 1000);

    if (eventStatus && typeof eventStatus === 'object' && !Array.isArray(eventStatus)) {
      for (const [evKey, val] of Object.entries(eventStatus)) {
        if (Object.prototype.hasOwnProperty.call(EVENT_DISPLAY_NAMES, evKey) && typeof val === 'boolean') {
          settings.eventStatus.set(evKey, val);
        }
      }
    }

    if (broadcastBanner && typeof broadcastBanner === 'object' && !Array.isArray(broadcastBanner)) {
      const level = ['info', 'warning', 'urgent', 'success'].includes(broadcastBanner.level)
        ? broadcastBanner.level
        : settings.broadcastBanner?.level || 'info';
      const linkStr = asString(broadcastBanner.link);
      const safeLink = linkStr.startsWith('/') ? linkStr.slice(0, 120) : '/events';
      settings.broadcastBanner = {
        enabled: Boolean(broadcastBanner.enabled),
        text: asString(broadcastBanner.text).slice(0, 300),
        link: safeLink,
        level
      };
    }

    if (authorityContacts && typeof authorityContacts === 'object' && !Array.isArray(authorityContacts)) {
      const allowedContactKeys = [
        'directorEmail',
        'directorName',
        'chairmanEmail',
        'chairmanName',
        'secretaryEmail',
        'secretaryName',
        'hodCseEmail',
        'hodCseName',
        'hodMcaEmail',
        'hodMcaName',
        'hodEeEmail',
        'hodEeName',
        'culturalHeadEmail',
        'culturalHeadName'
      ];
      for (const key of allowedContactKeys) {
        if (typeof authorityContacts[key] === 'string') {
          settings.authorityContacts[key] = authorityContacts[key].trim().slice(0, 180);
        }
      }
    }

    if (dailyReportSchedule && typeof dailyReportSchedule === 'object' && !Array.isArray(dailyReportSchedule)) {
      const existing = settings.dailyReportSchedule || {};
      const validSlots = Array.isArray(dailyReportSchedule.scheduleSlotsIst)
        ? [...new Set(
            dailyReportSchedule.scheduleSlotsIst
              .map((s) => String(s || '').trim())
              .filter((s) => parseSlotMinutes(s) !== null)
          )].sort()
        : existing.scheduleSlotsIst || DEFAULT_SLOTS_IST;

      const resolved = resolveScheduledRecipients(existing, {
        primaryToEmail: dailyReportSchedule.primaryToEmail,
        ccEmails: dailyReportSchedule.ccEmails
      });

      settings.dailyReportSchedule = {
        enabled:
          typeof dailyReportSchedule.enabled === 'boolean'
            ? dailyReportSchedule.enabled
            : existing.enabled ?? true,
        primaryToEmail: resolved.toEmails[0] || DEFAULT_PRIMARY_TO,
        ccEmails: resolved.ccEmails.length > 0 ? resolved.ccEmails : DEFAULT_CC_LIST,
        scheduleSlotsIst: validSlots.length > 0 ? validSlots : DEFAULT_SLOTS_IST,
        includeExcel:
          typeof dailyReportSchedule.includeExcel === 'boolean'
            ? dailyReportSchedule.includeExcel
            : existing.includeExcel ?? true,
        includeEventWiseDetails:
          typeof dailyReportSchedule.includeEventWiseDetails === 'boolean'
            ? dailyReportSchedule.includeEventWiseDetails
            : existing.includeEventWiseDetails ?? true,
        includeAllEvents:
          typeof dailyReportSchedule.includeAllEvents === 'boolean'
            ? dailyReportSchedule.includeAllEvents
            : existing.includeAllEvents ?? true,
        sentSlotHistory: Array.isArray(existing.sentSlotHistory) ? existing.sentSlotHistory : [],
        lastDispatchedSlotKey: existing.lastDispatchedSlotKey || '',
        lastDispatchedSlotLabel: existing.lastDispatchedSlotLabel || '',
        lastDispatchedAt: existing.lastDispatchedAt || null,
        lastDispatchStatus: existing.lastDispatchStatus || '',
        lastDispatchError: existing.lastDispatchError || ''
      };
    }

    await settings.save();
    SiteSetting.invalidateCache();
    res.json({ msg: 'Website settings updated successfully', settings });
  } catch (err) {
    console.error('updateSettings error:', err);
    res.status(500).json({ msg: 'Failed to update settings' });
  }
};

const REPORT_TYPE_META = {
  director_meeting_dossier: {
    badge: 'DIRECTOR MEETING & DAILY BRIEFING',
    subtitlePrefix: 'Complete Fest + Event-Wise + College Meeting Report',
    gradient: 'linear-gradient(135deg,#0f172a 0%,#1e3a8a 52%,#0284c7 100%)',
    accent: '#c88c32',
    defaultSalutation: 'Respected Director Sir, HOD & Core Committee,'
  },
  executive_summary: {
    badge: 'EXECUTIVE REGISTRATION REPORT',
    subtitlePrefix: 'Comprehensive Status & Breakdown',
    gradient: 'linear-gradient(135deg,#0f172a 0%,#1e3a8a 52%,#0284c7 100%)',
    accent: '#0284c7',
    defaultSalutation: 'Respected Sir / Ma’am,'
  },
  event_roster: {
    badge: 'EVENT-WISE REGISTRATION ROSTER',
    subtitlePrefix: 'Arena-Wise Teams & Participant Details',
    gradient: 'linear-gradient(135deg,#0f172a 0%,#0f766e 55%,#0284c7 100%)',
    accent: '#0d9488',
    defaultSalutation: 'Dear Coordinator / Recipient,'
  },
  college_digest: {
    badge: 'COLLEGE PARTICIPATION DIGEST',
    subtitlePrefix: 'Institution-Wise Teams & Student Count',
    gradient: 'linear-gradient(135deg,#0f172a 0%,#312e81 55%,#0284c7 100%)',
    accent: '#4f46e5',
    defaultSalutation: 'Dear Team / Recipient,'
  },
  today_snapshot: {
    badge: 'TODAY’S LIVE REGISTRATION SNAPSHOT',
    subtitlePrefix: 'Daily Registrations Digest (IST)',
    gradient: 'linear-gradient(135deg,#064e3b 0%,#047857 52%,#0284c7 100%)',
    accent: '#059669',
    defaultSalutation: 'Respected Sir / Ma’am,'
  },
  authority_digest: {
    badge: 'OFFICIAL STAKEHOLDER DOSSIER (HOD / DIRECTOR)',
    subtitlePrefix: 'Official Fest Status Briefing & Master Sheet',
    gradient: 'linear-gradient(135deg,#0f172a 0%,#1e3a8a 50%,#0369a1 100%)',
    accent: '#1d4ed8',
    defaultSalutation: 'Respected HOD Sir / Director Sir & Core Committee,'
  }
};

/**
 * Shared responsive Registration Report / Official Stakeholder Dossier builder & dispatcher.
 * Powers `/api/admin/send-registration-report`, `/api/admin/send-authority-report`,
 * and `/api/admin/send-stakeholder-report`, persisting full EmailLog audit & retry metadata.
 */
const handleRegistrationReportDispatch = async (req, res, isLegacyOrStakeholder = false) => {
  try {
    const {
      toEmails,
      directorEmail,
      ccEmails = [],
      bccEmails = [],
      dossierToHod = false,
      reportType = isLegacyOrStakeholder ? 'authority_digest' : 'director_meeting_dossier',
      track = 'all',
      event = 'all',
      collegeType = 'all',
      specificCollege = 'all',
      branch = 'all',
      year = 'all',
      teamType = 'all',
      dateFrom = '',
      dateTo = '',
      subject = '',
      salutation = '',
      remarks = '',
      attachExcel = true,
      includeRosterTable = true,
      includeEventWiseDetails = true,
      preferredSmtpUser = '',
      replyTo = '',
      previewHtmlOnly = false
    } = req.body || {};

    const meta = REPORT_TYPE_META[reportType] || REPORT_TYPE_META.director_meeting_dossier;

    const filterInput = {
      event: event && event !== 'all' ? event : undefined,
      track: (!event || event === 'all') && track !== 'all' ? track : undefined,
      collegeType,
      specificCollege,
      branch,
      year,
      teamType,
      dateFrom,
      dateTo
    };

    const query = buildRegistrationFilterQuery(filterInput);
    let istDayRange = null;
    if (reportType === 'today_snapshot' && !dateFrom && !dateTo) {
      istDayRange = getIstTodayRange();
      query.appliedAt = { $gte: istDayRange.start, $lt: istDayRange.end };
    }

    const teams = await EventTeam.find(query).sort({ appliedAt: -1 }).lean();
    const isSpecificEvent = Boolean(event && event !== 'all');
    const isFilteredSubScope = Boolean(
      isSpecificEvent ||
        (track && track !== 'all') ||
        (collegeType && collegeType !== 'all') ||
        (specificCollege && specificCollege !== 'all') ||
        (branch && branch !== 'all') ||
        (year && year !== 'all') ||
        (teamType && teamType !== 'all')
    );

    const stats = computeDetailedMeetingStats(teams, {
      includeAllCatalogEvents: !isFilteredSubScope
    });

    const scopeLabel = specificCollege && specificCollege !== 'all'
      ? specificCollege
      : event && event !== 'all'
        ? getEventDisplay(event)
        : track && track !== 'all'
          ? `${track.toUpperCase()} Track`
          : 'All Events & Colleges';

    const reportHtml = buildDetailedReportEmailHtml({
      teams,
      stats,
      badgeText: meta.badge,
      salutation: salutation || meta.defaultSalutation,
      scopeLabel,
      remarks,
      reportType,
      attachExcel,
      includeRosterTable,
      includeEventWiseDetails,
      isSpecificEvent
    });

    const slug = (event && event !== 'all' ? event : track && track !== 'all' ? track : 'All')
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const attachmentFilename = `CROSSROADS_2k27_${slug}_Dossier_${new Date().toISOString().split('T')[0]}.xlsx`;
    const resolvedSubject =
      subject?.trim() ||
      `${BRAND_NAME} – ${meta.badge} [${scopeLabel}]`;

    if (previewHtmlOnly) {
      return res.json({
        success: true,
        html: reportHtml,
        subject: resolvedSubject,
        attachmentFilename,
        stats: {
          totalTeams: stats.totalTeams,
          totalStudents: stats.totalStudents,
          totalColleges: stats.totalColleges,
          today: stats.today
        }
      });
    }

    const settings = await SiteSetting.getSettings();
    let finalToList = parseEmailList(toEmails);
    let validCc = parseEmailList(ccEmails);

    if (dossierToHod) {
      if (finalToList.length === 0) {
        finalToList = parseEmailList(settings.authorityContacts?.hodCseEmail || 'ag902065@gmail.com');
      }
      const autoCc = parseEmailList([
        settings.authorityContacts?.directorEmail || 'ag0567688@gmail.com',
        IDENTITY.email
      ]);
      autoCc.forEach((em) => {
        if (!finalToList.some((t) => t.toLowerCase() === em.toLowerCase()) &&
            !validCc.some((c) => c.toLowerCase() === em.toLowerCase())) {
          validCc.push(em);
        }
      });
    } else {
      if (finalToList.length === 0 && directorEmail) {
        finalToList = parseEmailList(directorEmail);
      }
      if (finalToList.length === 0 && isLegacyOrStakeholder) {
        finalToList = parseEmailList(settings.authorityContacts?.hodCseEmail || settings.authorityContacts?.directorEmail || 'ag902065@gmail.com');
      }
      if (isLegacyOrStakeholder && validCc.length === 0) {
        validCc = parseEmailList(settings.authorityContacts?.directorEmail || 'ag0567688@gmail.com');
      }
    }

    if (finalToList.length === 0) {
      return res.status(400).json({ msg: 'Please enter at least one valid recipient (To) email address' });
    }

    // Deduplicate CC against TO so only one email reaches each recipient cleanly
    const toLowerSet = new Set(finalToList.map((e) => e.toLowerCase()));
    validCc = validCc.filter((em) => !toLowerSet.has(em.toLowerCase()));

    const validBcc = parseEmailList(bccEmails);

    const logResult = await enqueueEmail(
      {
        category: isLegacyOrStakeholder || dossierToHod ? 'stakeholder_report' : 'registration_report',
        to: finalToList,
        cc: validCc,
        bcc: validBcc,
        replyTo: replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo.trim()) ? replyTo.trim() : '',
        subject: resolvedSubject,
        html: reportHtml,
        preferredSmtpUser: preferredSmtpUser && preferredSmtpUser !== 'auto' ? preferredSmtpUser : '',
        hasAttachment: Boolean(attachExcel),
        attachmentFilename,
        reportParams: attachExcel
          ? {
              attachExcel: true,
              filterInput,
              istDayRange,
              scopeLabel
            }
          : null
      },
      { sendImmediately: true }
    );

    if (!logResult.success) {
      return res.status(502).json({
        msg: `Dossier queued & failed (${logResult.error}). Logged in Email Queue & Logs for 1-click retry.`,
        logId: logResult.log?._id
      });
    }

    res.json({
      success: true,
      msg: `Official report dispatched to ${finalToList.join(', ')}${validCc.length > 0 ? ` (CC: ${validCc.join(', ')})` : ''} via ${logResult.sentVia}.`,
      to: finalToList,
      ccList: validCc,
      bccList: validBcc,
      sentVia: logResult.sentVia,
      logId: logResult.log?._id,
      teamsCount: stats.totalTeams,
      studentsCount: stats.totalStudents,
      collegesCount: stats.totalColleges
    });
  } catch (err) {
    console.error('Registration report dispatch error:', err);
    res.status(500).json({ msg: 'Failed to send registration report' });
  }
};

const getScheduledReportStatus = async (_req, res) => {
  try {
    const settings = await SiteSetting.getSettings({ bypassCache: true });
    const cfg = settings.dailyReportSchedule || {};
    res.json({
      success: true,
      schedule: cfg,
      nextSlot: getNextScheduledSlotInfo(cfg),
      environment: getSchedulerEnvironmentStatus(cfg)
    });
  } catch (err) {
    console.error('getScheduledReportStatus error:', err);
    res.status(500).json({ msg: 'Failed to load scheduled report status' });
  }
};

const runScheduledReportNow = async (req, res) => {
  try {
    const {
      mode = 'immediate',
      previewHtmlOnly = false,
      remarks = '',
      primaryToEmail,
      ccEmails,
      includeExcel,
      includeEventWiseDetails,
      includeAllEvents
    } = req.body || {};

    if (mode === 'due_check') {
      const checkResult = await checkAndRunDueScheduledReports({
        triggeredBy: 'admin_due_check'
      });
      const latestSettings = await SiteSetting.getSettings({ bypassCache: true });
      const sentItem = Array.isArray(checkResult?.dispatches)
        ? checkResult.dispatches.find((d) => d.success)
        : null;
      return res.json({
        success: true,
        ...checkResult,
        schedule: latestSettings.dailyReportSchedule || {},
        environment: getSchedulerEnvironmentStatus(latestSettings.dailyReportSchedule || {}),
        msg: sentItem
          ? `Caught up & sent scheduled report (${sentItem.slotLabel}) to ${sentItem.to?.join(', ')}${sentItem.cc?.length ? ` (CC: ${sentItem.cc.join(', ')})` : ''}.`
          : checkResult.reason === 'no_due_slot'
            ? `No pending slot due right now (${checkResult.istTime} IST). Upcoming slots run at 10:00 AM, 01:00 PM & 04:00 PM IST.`
            : `Scheduled check finished (${checkResult.reason || 'completed'}).`
      });
    }

    const hasOverrides =
      primaryToEmail !== undefined ||
      ccEmails !== undefined ||
      includeExcel !== undefined ||
      includeEventWiseDetails !== undefined ||
      includeAllEvents !== undefined;

    const result = await dispatchScheduledDailyReport({
      triggeredBy: 'manual',
      remarks,
      previewHtmlOnly: Boolean(previewHtmlOnly),
      overrides: hasOverrides
        ? {
            primaryToEmail,
            ccEmails,
            includeExcel,
            includeEventWiseDetails,
            includeAllEvents
          }
        : null
    });

    if (previewHtmlOnly) {
      return res.json(result);
    }

    if (!result.success) {
      return res.status(502).json({
        success: false,
        msg: `Scheduled meeting report failed (${result.error}). Logged in Email Queue & Logs for retry.`,
        logId: result.logId
      });
    }

    return res.json({
      ...result,
      msg: `Full Meeting Dossier + Excel sent to ${result.to.join(', ')}${result.cc.length > 0 ? ` (CC: ${result.cc.join(', ')})` : ''} via ${result.sentVia}.`
    });
  } catch (err) {
    console.error('runScheduledReportNow error:', err);
    return res.status(500).json({ msg: 'Failed to run scheduled meeting report' });
  }
};

const sendRegistrationReport = (req, res) => handleRegistrationReportDispatch(req, res, false);
const sendAuthorityReport = (req, res) => handleRegistrationReportDispatch(req, res, true);
const sendStakeholderReport = (req, res) => handleRegistrationReportDispatch(req, res, true);

// Email Queue & Audit Logs Endpoints
const getEmailLogs = async (req, res) => {
  try {
    const status = asString(req.query?.status) || 'all';
    const category = asString(req.query?.category) || 'all';
    const search = asString(req.query?.search);
    const limit = req.query?.limit;
    const query = {};
    if (status && status !== 'all' && ['queued', 'sending', 'sent', 'failed'].includes(status)) {
      query.status = status;
    }
    if (category && category !== 'all') query.category = category;
    if (search) {
      const rx = new RegExp(search.slice(0, 120).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { to: rx },
        { cc: rx },
        { subject: rx },
        { teamId: rx },
        { sentVia: rx },
        { lastError: rx }
      ];
    }

    const cappedLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 300);

    const [logs, statsFacet] = await Promise.all([
      EmailLog.find(query)
        .sort({ createdAt: -1 })
        .limit(cappedLimit)
        .select('-reportParams')
        .lean(),
      EmailLog.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const counts = { total: 0, queued: 0, sending: 0, sent: 0, failed: 0 };
    statsFacet.forEach((s) => {
      counts[s._id] = s.count;
      counts.total += s.count;
    });

    res.json({ logs, stats: counts });
  } catch (err) {
    console.error('Email logs fetch error:', err);
    res.status(500).json({ msg: 'Failed to load email logs' });
  }
};

const resendEmailLog = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const result = await resendEmailLogById(req.params.id);
    if (!result) {
      return res.status(404).json({ msg: 'Email log record not found' });
    }
    if (!result.success) {
      return res.status(502).json({
        success: false,
        msg: `Resend failed: ${result.error}`,
        log: result.log
      });
    }
    res.json({
      success: true,
      msg: `Email resent successfully to ${(result.log?.to || []).join(', ')} via ${result.sentVia}`,
      log: result.log,
      sentVia: result.sentVia
    });
  } catch (err) {
    console.error('Resend email log error:', err);
    res.status(500).json({ msg: 'Failed to resend email' });
  }
};

const processEmailQueueNow = async (req, res) => {
  try {
    const batchSize = Math.min(Math.max(parseInt(req.body?.batchSize || req.query?.batchSize, 10) || 15, 1), 50);
    const result = await processPendingEmailQueue(batchSize);
    res.json({
      success: true,
      msg: `Processed ${result.processed} queued email(s): ${result.sent} sent, ${result.failed} failed (${result.remainingQueued ?? 0} remaining).`,
      ...result
    });
  } catch (err) {
    console.error('Queue drain error:', err);
    res.status(500).json({ msg: 'Failed to process pending email queue' });
  }
};

// Failed / Interrupted Registrations Recovery Endpoints
const getFailedRegistrations = async (req, res) => {
  try {
    const status = asString(req.query?.status) || 'all';
    const errorType = asString(req.query?.errorType) || 'all';
    const search = asString(req.query?.search);
    const limit = req.query?.limit;
    const query = {};
    if (status && status !== 'all' && ['pending', 'contacted', 'resolved'].includes(status)) {
      query.followUpStatus = status;
    }
    if (
      errorType &&
      errorType !== 'all' &&
      ['server_error', 'validation_conflict', 'closed_gate', 'network_timeout', 'client_submit_error'].includes(errorType)
    ) {
      query.errorType = errorType;
    }

    if (search) {
      const rx = new RegExp(
        search.slice(0, 120).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      query.$or = [
        { teamName: rx },
        { 'leader.name': rx },
        { 'leader.email': rx },
        { 'leader.mobile': rx },
        { errorMessage: rx },
        { event: rx },
        { college: rx }
      ];
    }

    const cappedLimit = Math.min(Math.max(parseInt(limit, 10) || 120, 1), 300);

    const [logs, statusFacet, typeFacet] = await Promise.all([
      FailedRegistration.find(query)
        .sort({ occurredAt: -1 })
        .limit(cappedLimit)
        .select('-rawPayload')
        .lean(),
      FailedRegistration.aggregate([
        { $group: { _id: '$followUpStatus', count: { $sum: 1 } } }
      ]),
      FailedRegistration.aggregate([
        { $group: { _id: '$errorType', count: { $sum: 1 } } }
      ])
    ]);

    const stats = {
      total: 0,
      pending: 0,
      contacted: 0,
      resolved: 0,
      serverErrors: 0,
      conflicts: 0
    };
    statusFacet.forEach((s) => {
      if (Object.prototype.hasOwnProperty.call(stats, s._id)) {
        stats[s._id] = s.count;
      }
      stats.total += s.count;
    });
    typeFacet.forEach((t) => {
      if (t._id === 'server_error' || t._id === 'network_timeout') {
        stats.serverErrors += t.count;
      } else {
        stats.conflicts += t.count;
      }
    });

    res.json({ logs, stats });
  } catch (err) {
    console.error('Failed registrations fetch error:', err);
    res.status(500).json({ msg: 'Failed to load registration issue logs' });
  }
};

const updateFailedRegistration = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const { followUpStatus, adminNote } = req.body || {};
    const updates = {};
    if (followUpStatus && ['pending', 'contacted', 'resolved'].includes(followUpStatus)) {
      updates.followUpStatus = followUpStatus;
    }
    if (typeof adminNote === 'string') {
      updates.adminNote = adminNote.trim().slice(0, 1000);
    }

    const updated = await FailedRegistration.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ msg: 'Failed registration record not found' });

    res.json({
      success: true,
      msg: `Updated issue status to "${updated.followUpStatus}"`,
      log: updated
    });
  } catch (err) {
    console.error('updateFailedRegistration error:', err);
    res.status(500).json({ msg: 'Failed to update registration issue' });
  }
};

const deleteFailedRegistration = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const deleted = await FailedRegistration.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ msg: 'Failed registration record not found' });
    res.json({ success: true, msg: 'Issue log removed' });
  } catch (err) {
    console.error('deleteFailedRegistration error:', err);
    res.status(500).json({ msg: 'Failed to delete issue log' });
  }
};

// Event Coordinator Accounts & Event Assignment Management
const sanitizeCoordinatorEventIds = (rawEventIds) => {
  if (rawEventIds === undefined) return { ok: true, eventIds: [] };
  if (!Array.isArray(rawEventIds)) {
    return { ok: false, msg: 'eventIds must be an array of event IDs' };
  }
  const cleanIds = [...new Set(rawEventIds.map((ev) => String(ev || '').trim()).filter(Boolean))];
  const invalid = cleanIds.filter((ev) => !Object.prototype.hasOwnProperty.call(EVENT_DISPLAY_NAMES, ev));
  if (invalid.length > 0) {
    return { ok: false, msg: `Invalid event ID(s): ${invalid.join(', ')}` };
  }
  return { ok: true, eventIds: cleanIds };
};

const getCoordinators = async (_req, res) => {
  try {
    const coordinators = await Coordinator.find()
      .select('-passwordHash')
      .sort({ isActive: -1, name: 1 })
      .lean();
    res.json({ coordinators });
  } catch (err) {
    console.error('getCoordinators error:', err);
    res.status(500).json({ msg: 'Failed to fetch coordinator accounts' });
  }
};

const createCoordinator = async (req, res) => {
  try {
    const { name, email, mobile = '', password, eventIds = [] } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 120) : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanMobile = typeof mobile === 'string' ? mobile.trim().slice(0, 30) : '';

    if (!cleanName) {
      return res.status(400).json({ msg: 'Coordinator name is required' });
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ msg: 'Valid coordinator email address is required' });
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return res.status(400).json({ msg: 'Initial password must be between 6 and 128 characters' });
    }

    const evCheck = sanitizeCoordinatorEventIds(eventIds);
    if (!evCheck.ok) {
      return res.status(400).json({ msg: evCheck.msg });
    }

    const existing = await Coordinator.findOne({ email: cleanEmail }).select('_id').lean();
    if (existing) {
      return res.status(409).json({ msg: `A coordinator account for "${cleanEmail}" already exists` });
    }

    const created = await Coordinator.create({
      name: cleanName,
      email: cleanEmail,
      mobile: cleanMobile,
      passwordHash: Coordinator.hashPassword(password),
      role: 'coordinator',
      eventIds: evCheck.eventIds,
      isActive: true,
      mustChangePassword: false
    });

    res.status(201).json({
      success: true,
      msg: `Coordinator "${created.name}" created cleanly`,
      coordinator: created.toJSON()
    });
  } catch (err) {
    console.error('createCoordinator error:', err);
    if (err?.code === 11000) {
      return res.status(409).json({ msg: 'A coordinator with this email already exists' });
    }
    res.status(500).json({ msg: 'Failed to create coordinator account' });
  }
};

const updateCoordinator = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const { name, mobile, eventIds, isActive } = req.body || {};
    const updates = {};

    if (name !== undefined) {
      const cleanName = typeof name === 'string' ? name.trim().slice(0, 120) : '';
      if (!cleanName) return res.status(400).json({ msg: 'Coordinator name cannot be empty' });
      updates.name = cleanName;
    }

    if (mobile !== undefined) {
      updates.mobile = typeof mobile === 'string' ? mobile.trim().slice(0, 30) : '';
    }

    if (eventIds !== undefined) {
      const evCheck = sanitizeCoordinatorEventIds(eventIds);
      if (!evCheck.ok) return res.status(400).json({ msg: evCheck.msg });
      updates.eventIds = evCheck.eventIds;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        return res.status(400).json({ msg: 'isActive must be a boolean' });
      }
      updates.isActive = isActive;
      if (isActive) {
        updates.failedLoginAttempts = 0;
        updates.lockUntil = null;
      }
    }

    const updated = await Coordinator.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select('-passwordHash')
      .lean();

    if (!updated) return res.status(404).json({ msg: 'Coordinator account not found' });

    res.json({
      success: true,
      msg: `Coordinator "${updated.name}" updated successfully`,
      coordinator: updated
    });
  } catch (err) {
    console.error('updateCoordinator error:', err);
    res.status(500).json({ msg: 'Failed to update coordinator account' });
  }
};

const updateCoordinatorEvents = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const { eventIds } = req.body || {};
    const evCheck = sanitizeCoordinatorEventIds(eventIds);
    if (!evCheck.ok) {
      return res.status(400).json({ msg: evCheck.msg });
    }

    const updated = await Coordinator.findByIdAndUpdate(
      req.params.id,
      { $set: { eventIds: evCheck.eventIds } },
      { new: true, runValidators: true }
    )
      .select('-passwordHash')
      .lean();

    if (!updated) return res.status(404).json({ msg: 'Coordinator account not found' });

    res.json({
      success: true,
      msg: `Assigned ${evCheck.eventIds.length} event(s) to ${updated.name}`,
      coordinator: updated
    });
  } catch (err) {
    console.error('updateCoordinatorEvents error:', err);
    res.status(500).json({ msg: 'Failed to update coordinator event assignments' });
  }
};

const resetCoordinatorPassword = async (req, res) => {
  try {
    if (!ensureValidObjectId(req.params.id, res)) return;
    const { newPassword } = req.body || {};
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ msg: 'Initial/reset password must be 6 to 128 characters' });
    }

    const updated = await Coordinator.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          passwordHash: Coordinator.hashPassword(newPassword),
          mustChangePassword: false,
          passwordChangedAt: new Date(),
          failedLoginAttempts: 0,
          lockUntil: null
        }
      },
      { new: true }
    )
      .select('-passwordHash')
      .lean();

    if (!updated) return res.status(404).json({ msg: 'Coordinator account not found' });

    res.json({
      success: true,
      msg: `Password updated for ${updated.name}. Coordinator can sign in directly with the Admin-set password.`,
      coordinator: updated
    });
  } catch (err) {
    console.error('resetCoordinatorPassword error:', err);
    res.status(500).json({ msg: 'Failed to reset coordinator password' });
  }
};

module.exports = {
  login,
  getSmtpStatus,
  getAnalytics,
  getDashboardStats,
  getAdvancedInsights,
  getTeams,
  getAllRegistrations,
  getTeamById,
  updateTeam,
  updateRegistrationStatus,
  deleteTeam,
  resendConfirmationEmail,
  sendBulkConfirmations,
  sendPhotoUploadReminders,
  sendScheduleExtensionNotices,
  sendProjectDetailsReminders,
  exportExcel,
  uploadExcel,
  sendConditionalEmail,
  sendBroadcast,
  getBroadcasts,
  deleteBroadcast,
  getSettings,
  updateSettings,
  sendAuthorityReport,
  sendRegistrationReport,
  sendStakeholderReport,
  getScheduledReportStatus,
  runScheduledReportNow,
  getEmailLogs,
  resendEmailLog,
  processEmailQueueNow,
  getFailedRegistrations,
  updateFailedRegistration,
  deleteFailedRegistration,
  getCoordinators,
  createCoordinator,
  updateCoordinator,
  updateCoordinatorEvents,
  resetCoordinatorPassword
};
