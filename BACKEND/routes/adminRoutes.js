const express = require('express');
const path = require('path');
const router = express.Router();
const multer = require('multer');
const protect = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const {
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
} = require('../controllers/adminController');
const {
  getAdminRsvpDashboard,
  getAdminRsvpRegistrations,
  getAdminRsvpRegistrationById,
  previewAdminRsvpCampaign,
  sendAdminRsvpCampaign,
  scheduleAdminRsvpCampaign,
  getAdminRsvpCampaigns,
  cancelAdminRsvpCampaign,
  retryAdminRsvpCampaign,
  getAdminRsvpEmailLogs,
  retrySingleAdminDeliveryLog,
  adminCorrectRsvpRegistration,
  updateAdminRsvpSettings,
  exportAdminRsvpExcel,
  exportAdminAttendancePdf,
  exportAdminAttendanceExcel,
  generateEventAttendanceSnapshot,
  listEventAttendanceSnapshots,
  getAdminAnnouncements,
  createAdminAnnouncement,
  deleteAdminAnnouncement
} = require('../controllers/rsvpController');

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: 'Too many login attempts from this network. Please wait 15 minutes and try again.'
});

const ALLOWED_EXCEL_EXTS = new Set(['.xlsx', '.xls']);
const ALLOWED_EXCEL_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel'
]);

// Multer in-memory storage for Excel uploads with strict extension, MIME, and 5MB cap
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(String(file?.originalname || '')).toLowerCase();
    const mime = String(file?.mimetype || '').toLowerCase();
    if (!ALLOWED_EXCEL_EXTS.has(ext) || !ALLOWED_EXCEL_MIMES.has(mime)) {
      const err = new Error('Only valid Excel (.xlsx or .xls) files are permitted');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  }
});

const handleExcelUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(err.status || 400).json({ msg: err.message || 'Invalid Excel file upload' });
    }
    return next();
  });
};

// Authentication (brute-force rate limited) & SMTP Pool Status
router.post('/login', loginLimiter, login);
router.get('/smtp-status', protect, getSmtpStatus);

// Analytics ($facet single-query pipeline), Advanced Insights & Registrations Management ($text full-text)
router.get('/analytics', protect, getAnalytics);
router.get('/stats', protect, getDashboardStats);
router.get('/insights', protect, getAdvancedInsights);
router.get('/teams', protect, getTeams);
router.get('/registrations', protect, getAllRegistrations);
router.get('/teams/:id', protect, getTeamById);
router.put('/teams/:id', protect, updateTeam);
router.patch('/teams/:id/status', protect, updateRegistrationStatus);
router.patch('/registrations/:id/status', protect, updateRegistrationStatus);
router.delete('/teams/:id', protect, deleteTeam);

// Candidate Registration Confirmation Emails (TO: Leader, CC: Members) via EmailLog + Round Robin
router.post('/teams/:id/resend-confirmation', protect, resendConfirmationEmail);
router.post('/teams/bulk-confirmations', protect, sendBulkConfirmations);
router.post('/teams/send-photo-reminders', protect, sendPhotoUploadReminders);
router.post('/teams/send-schedule-extension', protect, sendScheduleExtensionNotices);
router.post('/teams/send-project-details-reminders', protect, sendProjectDetailsReminders);

// Email Queue & Resilient Delivery Logs
router.get('/email-logs', protect, getEmailLogs);
router.post('/email-logs/process-queue', protect, processEmailQueueNow);
router.post('/email-logs/:id/resend', protect, resendEmailLog);

// Failed / Interrupted Registration Recovery Logs
router.get('/failed-registrations', protect, getFailedRegistrations);
router.patch('/failed-registrations/:id', protect, updateFailedRegistration);
router.delete('/failed-registrations/:id', protect, deleteFailedRegistration);

// Excel Operations (Filter-wise Upload & In-Memory Formatted RowSpan/ColSpan Export)
router.get('/export', protect, exportExcel);
router.post('/upload-excel', protect, handleExcelUpload, uploadExcel);

// Conditional Email & Broadcast Messaging (Queued + Round Robin Logged)
router.post('/send-conditional-email', protect, sendConditionalEmail);
router.post('/broadcast', protect, sendBroadcast);
router.post('/send-broadcast', protect, sendBroadcast);
router.get('/broadcasts', protect, getBroadcasts);
router.delete('/broadcasts/:id', protect, deleteBroadcast);

// Site Controls & Settings
router.get('/settings', protect, getSettings);
router.put('/settings', protect, updateSettings);

// Share Registration Reports & Official Stakeholder Dossiers (HOD / Director + any custom recipients)
router.post('/send-registration-report', protect, sendRegistrationReport);
router.post('/send-authority-report', protect, sendAuthorityReport);
router.post('/send-stakeholder-report', protect, sendStakeholderReport);
router.get('/scheduled-report/status', protect, getScheduledReportStatus);
router.post('/scheduled-report/run-now', protect, runScheduledReportNow);

// Event Coordinator Management (Create, Assign Events, Activate/Deactivate, Reset Password)
router.get('/coordinators', protect, getCoordinators);
router.post('/coordinators', protect, createCoordinator);
router.put('/coordinators/:id', protect, updateCoordinator);
router.patch('/coordinators/:id/events', protect, updateCoordinatorEvents);
router.post('/coordinators/:id/reset-password', protect, resetCoordinatorPassword);

// RSVP Management & Attendance Snapshot Control Room
router.get('/rsvp/dashboard', protect, getAdminRsvpDashboard);
router.get('/rsvp/registrations', protect, getAdminRsvpRegistrations);
router.get('/rsvp/registrations/:id', protect, getAdminRsvpRegistrationById);
router.patch('/rsvp/registrations/:id/correction', protect, adminCorrectRsvpRegistration);
router.post('/rsvp/campaigns/preview', protect, previewAdminRsvpCampaign);
router.post('/rsvp/campaigns/send', protect, sendAdminRsvpCampaign);
router.post('/rsvp/campaigns/schedule', protect, scheduleAdminRsvpCampaign);
router.get('/rsvp/campaigns', protect, getAdminRsvpCampaigns);
router.patch('/rsvp/campaigns/:id/cancel', protect, cancelAdminRsvpCampaign);
router.post('/rsvp/campaigns/:id/retry', protect, retryAdminRsvpCampaign);
router.get('/rsvp/email-logs', protect, getAdminRsvpEmailLogs);
router.post('/rsvp/email-logs/:id/retry', protect, retrySingleAdminDeliveryLog);
router.put('/rsvp/settings', protect, updateAdminRsvpSettings);
router.get('/rsvp/export', protect, exportAdminRsvpExcel);
router.get('/rsvp/attendance-sheet', protect, exportAdminAttendancePdf);
router.get('/rsvp/attendance-excel', protect, exportAdminAttendanceExcel);
router.post('/rsvp/attendance-snapshot', protect, generateEventAttendanceSnapshot);
router.get('/rsvp/attendance-snapshot', protect, listEventAttendanceSnapshots);

// Student Dashboard Targeted Announcements
router.get('/announcements', protect, getAdminAnnouncements);
router.post('/announcements', protect, createAdminAnnouncement);
router.delete('/announcements/:id', protect, deleteAdminAnnouncement);

module.exports = router;
