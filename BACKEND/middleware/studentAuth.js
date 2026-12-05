const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const StudentAccount = require('../models/StudentAccount');
const EventTeam = require('../models/EventTeam');

/**
 * Authenticate Student Team Leader JWTs against live DB state, tokenVersion, and passwordChangedAt.
 */
const protectStudent = async (req, res, next) => {
  const bearerHeader = req.headers.authorization;
  const bearerToken =
    typeof bearerHeader === 'string' && bearerHeader.startsWith('Bearer ')
      ? bearerHeader.slice(7).trim()
      : '';
  const token = req.header('x-auth-token') || bearerToken;

  if (!token) {
    return res.status(401).json({ msg: 'No student authentication token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    if (!decoded?.id || decoded.role !== 'student_leader') {
      return res.status(403).json({ msg: 'Forbidden: team leader access required' });
    }

    const account = await StudentAccount.findOne({
      _id: decoded.id,
      accountStatus: 'active'
    }).lean();

    if (!account) {
      return res.status(403).json({ msg: 'Student account inactive or not found' });
    }

    if ((account.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
      return res.status(401).json({
        code: 'SESSION_INVALIDATED',
        msg: 'Session has been invalidated. Please sign in again.'
      });
    }

    if (account.passwordChangedAt && decoded.iat) {
      const changedEpochMs = new Date(account.passwordChangedAt).getTime();
      const issuedEpochMs = decoded.iat * 1000;
      if (issuedEpochMs < changedEpochMs - 1500) {
        return res.status(401).json({
          code: 'SESSION_EXPIRED_AFTER_PASSWORD_CHANGE',
          msg: 'Session expired after password update. Please log in again.'
        });
      }
    }

    req.student = {
      id: account._id.toString(),
      email: account.email,
      authorizedRegistrationIds: (account.authorizedRegistrationIds || []).map((id) => id.toString()),
      mustChangePassword: Boolean(account.mustChangePassword),
      emailVerifiedAt: account.emailVerifiedAt || null,
      passwordChangedAt: account.passwordChangedAt || null,
      tokenVersion: account.tokenVersion || 0,
      scope: decoded.scope || (account.mustChangePassword ? 'password_change_only' : 'full')
    };

    return next();
  } catch {
    return res.status(401).json({ msg: 'Invalid or expired student session token' });
  }
};

/**
 * Enforce mandatory first-login password update across every protected dashboard, team, and RSVP endpoint.
 */
const requireStudentPasswordChanged = (req, res, next) => {
  if (req.student?.mustChangePassword || req.student?.scope === 'password_change_only') {
    return res.status(403).json({
      code: 'PASSWORD_CHANGE_REQUIRED',
      msg: 'Mandatory first-login password update required before accessing the Student Dashboard.'
    });
  }
  return next();
};

/**
 * Strict IDOR guard: confirms registration exists AND belongs strictly to the authenticated Team Leader.
 */
const authorizeStudentRegistration = async (req, res, registrationParam) => {
  const rawId = String(registrationParam || '').trim();
  if (!mongoose.isValidObjectId(rawId)) {
    res.status(400).json({ msg: 'Invalid registration ID format' });
    return null;
  }

  const authorizedIds = new Set(req.student?.authorizedRegistrationIds || []);
  const team = await EventTeam.findOne({
    _id: rawId,
    'leader.email': req.student.email
  });

  if (!team || !authorizedIds.has(team._id.toString())) {
    res.status(403).json({
      code: 'REGISTRATION_ACCESS_DENIED',
      msg: 'Forbidden: you are not the authorized Team Leader for this registration.'
    });
    return null;
  }

  return team;
};

module.exports = {
  protectStudent,
  requireStudentPasswordChanged,
  authorizeStudentRegistration
};
