const express = require('express');
const {
  registerEventTeam,
  checkRegistrationAvailability,
  reportClientRegistrationIssue,
  getPublicSettings,
  uploadProfilePhoto,
  deleteProfilePhoto,
  sendLeaderVerificationOtp,
  verifyLeaderVerificationOtp
} = require('../controllers/eventRegisterController');
const { createRateLimiter } = require('../middleware/rateLimit');
const { createProfilePhotoUploadMiddleware } = require('../utils/cloudinaryUpload');

const router = express.Router();

const registerLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 180,
  message: 'High registration traffic from your network. Please wait a few seconds and retry.'
});

const otpLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many OTP verification requests from your network. Please wait a few minutes and retry.'
});

const handlePhotoUpload = createProfilePhotoUploadMiddleware({ errorKey: 'message' });

router.get('/settings', getPublicSettings);
router.post('/check-availability', registerLimiter, checkRegistrationAvailability);
router.post('/send-leader-otp', otpLimiter, sendLeaderVerificationOtp);
router.post('/verify-leader-otp', otpLimiter, verifyLeaderVerificationOtp);
router.post('/upload-photo', registerLimiter, handlePhotoUpload, uploadProfilePhoto);
router.post('/delete-photo', registerLimiter, deleteProfilePhoto);
router.post('/event-register', registerLimiter, registerEventTeam);
router.post('/log-registration-issue', registerLimiter, reportClientRegistrationIssue);

module.exports = router;
