const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const DEFAULT_TEMP_PASSWORD = 'Crossroads@2027';
const BCRYPT_SALT_ROUNDS = 12;

const hashPassword = (plainPassword) => {
  if (!plainPassword || typeof plainPassword !== 'string' || plainPassword.length < 8) {
    throw new Error('Password must be at least 8 characters long');
  }
  return bcrypt.hashSync(plainPassword, BCRYPT_SALT_ROUNDS);
};

const verifyPasswordHash = (plainPassword, storedHash) => {
  if (!plainPassword || !storedHash || typeof plainPassword !== 'string') {
    return false;
  }
  try {
    return bcrypt.compareSync(plainPassword, storedHash);
  } catch {
    return false;
  }
};

const hashSecretToken = (value) =>
  crypto
    .createHash('sha256')
    .update(String(value || ''))
    .digest('hex');

const verifySecretToken = (plainValue, storedHex) => {
  if (!plainValue || !storedHex) return false;
  try {
    const computed = Buffer.from(hashSecretToken(plainValue), 'hex');
    const stored = Buffer.from(String(storedHex), 'hex');
    if (computed.length !== stored.length) return false;
    return crypto.timingSafeEqual(computed, stored);
  } catch {
    return false;
  }
};

/**
 * Evaluate full Student Dashboard password strength and explicit policy checklist.
 */
const validatePasswordStrength = (password) => {
  const pwd = typeof password === 'string' ? password : '';
  const rules = {
    minLength: pwd.length >= 8,
    maxLength: pwd.length <= 128,
    hasUppercase: /[A-Z]/.test(pwd),
    hasLowercase: /[a-z]/.test(pwd),
    hasDigit: /[0-9]/.test(pwd),
    hasSpecial: /[^A-Za-z0-9\s]/.test(pwd),
    notDefaultPassword: pwd !== DEFAULT_TEMP_PASSWORD && pwd.toLowerCase() !== DEFAULT_TEMP_PASSWORD.toLowerCase()
  };

  const valid = Object.values(rules).every(Boolean);
  let error = '';
  if (!rules.minLength || !rules.maxLength) {
    error = 'Password must be between 8 and 128 characters long.';
  } else if (!rules.hasUppercase) {
    error = 'Password must contain at least one uppercase letter.';
  } else if (!rules.hasLowercase) {
    error = 'Password must contain at least one lowercase letter.';
  } else if (!rules.hasDigit) {
    error = 'Password must contain at least one numeric digit.';
  } else if (!rules.hasSpecial) {
    error = 'Password must contain at least one special character.';
  } else if (!rules.notDefaultPassword) {
    error = 'Password must not match the temporary default password.';
  }

  return { valid, rules, error };
};

const studentAccountSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    authorizedRegistrationIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EventTeam'
      }
    ],
    mustChangePassword: {
      type: Boolean,
      default: true,
      index: true
    },
    emailVerifiedAt: {
      type: Date,
      default: null
    },
    passwordChangedAt: {
      type: Date,
      default: null
    },
    tokenVersion: {
      type: Number,
      default: 0
    },
    failedLoginAttempts: {
      type: Number,
      default: 0
    },
    accountLockedUntil: {
      type: Date,
      default: null
    },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      index: true
    },
    lastLoginAt: {
      type: Date,
      default: null
    },
    otpHash: {
      type: String,
      default: '',
      select: false
    },
    otpPurpose: {
      type: String,
      enum: ['', 'login_team_id', 'verify_default_password', 'password_reset'],
      default: '',
      select: false
    },
    otpExpiresAt: {
      type: Date,
      default: null,
      select: false
    },
    otpAttempts: {
      type: Number,
      default: 0,
      select: false
    },
    otpTeamIdContext: {
      type: String,
      default: '',
      select: false
    },
    otpLastSentAt: {
      type: Date,
      default: null,
      select: false
    },
    resetTokenHash: {
      type: String,
      default: '',
      select: false
    },
    resetTokenExpiresAt: {
      type: Date,
      default: null,
      select: false
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.otpHash;
        delete ret.otpPurpose;
        delete ret.otpExpiresAt;
        delete ret.otpAttempts;
        delete ret.otpTeamIdContext;
        delete ret.otpLastSentAt;
        delete ret.resetTokenHash;
        delete ret.resetTokenExpiresAt;
        return ret;
      }
    }
  }
);

studentAccountSchema.index({ authorizedRegistrationIds: 1 });

studentAccountSchema.statics.DEFAULT_TEMP_PASSWORD = DEFAULT_TEMP_PASSWORD;
studentAccountSchema.statics.hashPassword = hashPassword;
studentAccountSchema.statics.hashSecretToken = hashSecretToken;
studentAccountSchema.statics.verifySecretToken = verifySecretToken;
studentAccountSchema.statics.validatePasswordStrength = validatePasswordStrength;

studentAccountSchema.methods.verifyPassword = function verifyPassword(plainPassword) {
  return verifyPasswordHash(plainPassword, this.passwordHash);
};

module.exports = mongoose.model('StudentAccount', studentAccountSchema);
