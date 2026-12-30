const express = require('express');
const router = express.Router();
const { createRateLimiter } = require('../middleware/rateLimit');
const { protectStudent, requireStudentPasswordChanged } = require('../middleware/studentAuth');
const { createProfilePhotoUploadMiddleware } = require('../utils/cloudinaryUpload');
const {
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
} = require('../controllers/studentController');
const {
  getStudentRsvpDetails,
  submitStudentRsvp,
  verifyStudentRsvp,
  getStudentRsvpHistory
} = require('../controllers/rsvpController');

const studentAuthLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many student authentication attempts from this network. Please wait 15 minutes and try again.'
});

const studentOtpLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many OTP or password reset requests. Please wait 15 minutes and retry.'
});

const handleStudentPhotoUpload = createProfilePhotoUploadMiddleware({ errorKey: 'msg' });

// Authentication & Password Lifecycle
router.post('/login', studentAuthLimiter, studentLogin);
router.post('/login/team-id', studentOtpLimiter, initiateTeamIdOtpLogin);
router.post('/verify-otp', studentAuthLimiter, verifyStudentOtp);
router.post('/forgot-password', studentOtpLimiter, forgotStudentPassword);
router.post('/reset-password', studentOtpLimiter, resetStudentPassword);
router.post('/change-password', protectStudent, changeStudentPassword);
router.post('/logout', protectStudent, studentLogout);
router.get('/me', protectStudent, getStudentProfile);

// Protected Dashboard Routes (blocked until mandatory first-login password update completed)
router.get('/dashboard', protectStudent, requireStudentPasswordChanged, getStudentDashboard);
router.get('/registrations', protectStudent, requireStudentPasswordChanged, getStudentRegistrations);
router.get('/registrations/:id', protectStudent, requireStudentPasswordChanged, getStudentRegistrationDetails);
router.get('/registrations/:id/members', protectStudent, requireStudentPasswordChanged, getStudentTeamMembers);
router.patch('/registrations/:id/members/:memberId', protectStudent, requireStudentPasswordChanged, updateStudentTeamMember);
router.post('/registrations/:id/members/:memberId/photo', protectStudent, requireStudentPasswordChanged, handleStudentPhotoUpload, updateStudentMemberPhoto);
router.delete('/registrations/:id/members/:memberId', protectStudent, requireStudentPasswordChanged, removeStudentTeamMember);
router.patch('/registrations/:id/project', protectStudent, requireStudentPasswordChanged, updateStudentProjectDetails);
router.put('/registrations/:id/project', protectStudent, requireStudentPasswordChanged, updateStudentProjectDetails);
router.post('/leader/photo', protectStudent, requireStudentPasswordChanged, handleStudentPhotoUpload, updateStudentLeaderPhoto);
router.get('/announcements', protectStudent, requireStudentPasswordChanged, getStudentAnnouncements);
router.get('/event-schedule', protectStudent, requireStudentPasswordChanged, getStudentEventSchedule);

// Student RSVP Workflow Routes
router.get('/registrations/:id/rsvp', protectStudent, requireStudentPasswordChanged, getStudentRsvpDetails);
router.post('/registrations/:id/rsvp/submit', protectStudent, requireStudentPasswordChanged, submitStudentRsvp);
router.post('/registrations/:id/rsvp/verify', protectStudent, requireStudentPasswordChanged, verifyStudentRsvp);
router.get('/registrations/:id/rsvp/history', protectStudent, requireStudentPasswordChanged, getStudentRsvpHistory);

module.exports = router;
