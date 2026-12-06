const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { EVENT_DISPLAY_NAMES } = require('../utils/mailer');

const VALID_EVENT_IDS = Object.keys(EVENT_DISPLAY_NAMES);
const BCRYPT_SALT_ROUNDS = 12;

const hashPassword = (plainPassword) => {
  if (!plainPassword || typeof plainPassword !== 'string' || plainPassword.length < 6) {
    throw new Error('Password must be at least 6 characters long');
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

const coordinatorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    mobile: {
      type: String,
      trim: true,
      default: '',
      maxlength: 30
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ['coordinator'],
      default: 'coordinator',
      immutable: true
    },
    eventIds: {
      type: [
        {
          type: String,
          enum: VALID_EVENT_IDS
        }
      ],
      default: []
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    mustChangePassword: {
      type: Boolean,
      default: false
    },
    failedLoginAttempts: {
      type: Number,
      default: 0
    },
    lockUntil: {
      type: Date,
      default: null
    },
    lastLoginAt: {
      type: Date,
      default: null
    },
    passwordChangedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        return ret;
      }
    }
  }
);

coordinatorSchema.index({ eventIds: 1, isActive: 1 });

coordinatorSchema.statics.VALID_EVENT_IDS = VALID_EVENT_IDS;
coordinatorSchema.statics.hashPassword = hashPassword;

coordinatorSchema.methods.verifyPassword = function (plainPassword) {
  return verifyPasswordHash(plainPassword, this.passwordHash);
};

module.exports = mongoose.model('Coordinator', coordinatorSchema);
