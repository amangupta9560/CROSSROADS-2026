const express = require('express');
const router = express.Router();
const { createRateLimiter } = require('../middleware/rateLimit');
const {
  protectCoordinator,
  requireCoordinatorPasswordChanged
} = require('../middleware/coordinatorAuth');
const {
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
} = require('../controllers/coordinatorController');
const {
  getCoordinatorRsvpDashboard,
  getCoordinatorRsvpRegistrations,
  getCoordinatorRsvpRegistrationById,
  exportCoordinatorRsvpExcel,
  exportCoordinatorRsvpAttendancePdf,
  exportCoordinatorRsvpAttendanceExcel
} = require('../controllers/rsvpController');

const coordinatorLoginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many coordinator login attempts. Please wait 15 minutes and try again.'
});

// Auth & Mandatory First-Login Password Management
router.post('/login', coordinatorLoginLimiter, coordinatorLogin);
router.get('/me', protectCoordinator, getCoordinatorProfile);
router.post('/change-password', protectCoordinator, changeCoordinatorPassword);

// Strict Read-Only, Event-Scoped Registration & Export Routes
router.get('/dashboard', protectCoordinator, requireCoordinatorPasswordChanged, getCoordinatorDashboard);
router.get('/registrations', protectCoordinator, requireCoordinatorPasswordChanged, getCoordinatorRegistrations);
router.get('/registrations/:id', protectCoordinator, requireCoordinatorPasswordChanged, getCoordinatorRegistrationById);
router.get('/export', protectCoordinator, requireCoordinatorPasswordChanged, exportCoordinatorExcel);
router.get('/attendance-sheet', protectCoordinator, requireCoordinatorPasswordChanged, exportCoordinatorAttendancePdf);

// Event-Scoped Email Audit Logs & Participant Notice Dispatch
router.get('/email-logs', protectCoordinator, requireCoordinatorPasswordChanged, getCoordinatorEmailLogs);
router.post('/email/preview', protectCoordinator, requireCoordinatorPasswordChanged, previewCoordinatorEventEmail);
router.post('/email/send', protectCoordinator, requireCoordinatorPasswordChanged, sendCoordinatorEventEmail);

// Strict Read-Only Event-Scoped RSVP & Confirmed Attendance Routes
router.get('/rsvp/dashboard', protectCoordinator, requireCoordinatorPasswordChanged, getCoordinatorRsvpDashboard);
router.get('/rsvp/registrations', protectCoordinator, requireCoordinatorPasswordChanged, getCoordinatorRsvpRegistrations);
router.get('/rsvp/registrations/:id', protectCoordinator, requireCoordinatorPasswordChanged, getCoordinatorRsvpRegistrationById);
router.get('/rsvp/export', protectCoordinator, requireCoordinatorPasswordChanged, exportCoordinatorRsvpExcel);
router.get('/rsvp/attendance-sheet', protectCoordinator, requireCoordinatorPasswordChanged, exportCoordinatorRsvpAttendancePdf);
router.get('/rsvp/attendance-excel', protectCoordinator, requireCoordinatorPasswordChanged, exportCoordinatorRsvpAttendanceExcel);

module.exports = router;
