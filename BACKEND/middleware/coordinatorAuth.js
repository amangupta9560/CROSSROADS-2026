const jwt = require('jsonwebtoken');
const Coordinator = require('../models/Coordinator');

/**
 * Authenticate Event Coordinator JWTs and re-verify active database state & session freshness.
 * Rejects admin tokens, student tokens, deactivated accounts, and stale pre-password-change tokens.
 */
const protectCoordinator = async (req, res, next) => {
  const bearerHeader = req.headers.authorization;
  const bearerToken =
    typeof bearerHeader === 'string' && bearerHeader.startsWith('Bearer ')
      ? bearerHeader.slice(7).trim()
      : '';
  const token = req.header('x-auth-token') || bearerToken;

  if (!token) {
    return res.status(401).json({ msg: 'No authentication token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256']
    });

    if (!decoded?.id || decoded.role !== 'coordinator') {
      return res.status(403).json({ msg: 'Forbidden: coordinator role required' });
    }

    const coordinator = await Coordinator.findOne({ _id: decoded.id, isActive: true })
      .select('_id name email mobile role eventIds mustChangePassword passwordChangedAt')
      .lean();

    if (!coordinator || coordinator.role !== 'coordinator') {
      return res.status(403).json({ msg: 'Forbidden: coordinator account inactive or not found' });
    }

    if (coordinator.passwordChangedAt && decoded.iat) {
      const changedEpochMs = new Date(coordinator.passwordChangedAt).getTime();
      const issuedEpochMs = decoded.iat * 1000;
      if (issuedEpochMs < changedEpochMs - 1500) {
        return res.status(401).json({ msg: 'Session expired after password update. Please log in again.' });
      }
    }

    req.coordinator = {
      id: coordinator._id.toString(),
      name: coordinator.name,
      email: coordinator.email,
      mobile: coordinator.mobile || '',
      role: coordinator.role,
      eventIds: Array.isArray(coordinator.eventIds) ? coordinator.eventIds : [],
      mustChangePassword: Boolean(coordinator.mustChangePassword)
    };

    return next();
  } catch {
    return res.status(401).json({ msg: 'Invalid or expired coordinator token' });
  }
};

/**
 * Block data endpoints until initial password has been changed by the coordinator.
 */
const requireCoordinatorPasswordChanged = (req, res, next) => {
  if (req.coordinator?.mustChangePassword) {
    return res.status(403).json({
      code: 'PASSWORD_CHANGE_REQUIRED',
      msg: 'Password update required on first login before accessing event data.'
    });
  }
  return next();
};

/**
 * Resolve & authorize the requested eventId strictly against the coordinator's DB-assigned eventIds.
 * Never allows `'all'` or unauthorized event slugs via URL params, query strings, or body payloads.
 */
const resolveAuthorizedEvent = (req, res, rawRequestedEvent) => {
  const assigned = Array.isArray(req.coordinator?.eventIds) ? req.coordinator.eventIds : [];
  const assignedSet = new Set(assigned);

  if (assignedSet.size === 0) {
    res.status(403).json({
      code: 'NO_EVENT_ASSIGNED',
      msg: 'No event is assigned to your coordinator account. Please contact the Admin.'
    });
    return null;
  }

  if (rawRequestedEvent !== undefined && rawRequestedEvent !== null && rawRequestedEvent !== '') {
    if (typeof rawRequestedEvent !== 'string') {
      res.status(400).json({ msg: 'Invalid event parameter format' });
      return null;
    }
    const clean = rawRequestedEvent.trim();
    if (!assignedSet.has(clean)) {
      res.status(403).json({
        code: 'EVENT_ACCESS_DENIED',
        msg: 'Forbidden: you do not have permission to access registrations for this event.'
      });
      return null;
    }
    return clean;
  }

  return assigned[0];
};

module.exports = {
  protectCoordinator,
  requireCoordinatorPasswordChanged,
  resolveAuthorizedEvent
};
