const crypto = require('crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const OTP_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const OTP_DIGITS = '23456789';
const OTP_ALPHANUM = `${OTP_LETTERS}${OTP_DIGITS}`;

const registrationOtpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    otpHash: {
      type: String,
      default: '',
      select: false
    },
    expiresAt: {
      type: Date,
      default: null
    },
    attempts: {
      type: Number,
      default: 0
    },
    lastSentAt: {
      type: Date,
      default: null
    },
    verifiedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

/**
 * Generate an unambiguous 6-character uppercase alphanumeric OTP guaranteed to include
 * both letters and numeric digits.
 */
registrationOtpSchema.statics.generateAlphanumericOtp = function generateAlphanumericOtp(length = 6) {
  const safeLen = Math.max(6, Number(length) || 6);
  const chars = [
    OTP_LETTERS[crypto.randomInt(0, OTP_LETTERS.length)],
    OTP_LETTERS[crypto.randomInt(0, OTP_LETTERS.length)],
    OTP_DIGITS[crypto.randomInt(0, OTP_DIGITS.length)],
    OTP_DIGITS[crypto.randomInt(0, OTP_DIGITS.length)]
  ];

  while (chars.length < safeLen) {
    chars.push(OTP_ALPHANUM[crypto.randomInt(0, OTP_ALPHANUM.length)]);
  }

  // Fisher-Yates shuffle using crypto.randomInt
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
};

registrationOtpSchema.statics.hashOtp = function hashOtp(plainOtp) {
  const normalized = String(plainOtp || '').trim().toUpperCase();
  return crypto.createHash('sha256').update(normalized).digest('hex');
};

registrationOtpSchema.statics.verifyOtpHash = function verifyOtpHash(plainOtp, storedHash) {
  if (!plainOtp || !storedHash || typeof plainOtp !== 'string') return false;
  try {
    const computed = Buffer.from(this.hashOtp(plainOtp), 'hex');
    const stored = Buffer.from(String(storedHash), 'hex');
    if (computed.length !== stored.length) return false;
    return crypto.timingSafeEqual(computed, stored);
  } catch {
    return false;
  }
};

registrationOtpSchema.statics.signVerificationToken = function signVerificationToken(email) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is required to sign registration email verification tokens');
  }
  const normalizedEmail = String(email || '').trim().toLowerCase();
  return jwt.sign(
    {
      purpose: 'registration_leader_email_verified',
      email: normalizedEmail
    },
    secret,
    { algorithm: 'HS256', expiresIn: '2h' }
  );
};

registrationOtpSchema.statics.verifyVerificationToken = function verifyVerificationToken(
  token,
  expectedEmail
) {
  const secret = process.env.JWT_SECRET;
  if (!secret || !token || typeof token !== 'string') return false;
  const normalizedExpected = String(expectedEmail || '').trim().toLowerCase();
  if (!normalizedExpected) return false;

  try {
    const decoded = jwt.verify(token.trim(), secret, { algorithms: ['HS256'] });
    return (
      decoded?.purpose === 'registration_leader_email_verified' &&
      String(decoded?.email || '').trim().toLowerCase() === normalizedExpected
    );
  } catch {
    return false;
  }
};

module.exports = mongoose.model('RegistrationOtp', registrationOtpSchema);
