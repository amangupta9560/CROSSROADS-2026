const EventTeam = require('../models/EventTeam');
const StudentAccount = require('../models/StudentAccount');
const RSVPRecord = require('../models/RSVPRecord');
const { buildInitialParticipantResponses, syncRsvpRosterWithTeam } = require('./rsvpDomain');

/**
 * Normalize legacy member subdocuments so every teammate always carries a persisted deterministic memberId.
 */
async function ensureTeamMembersHaveStableIds(teamDoc, existingRsvp = null) {
  if (!teamDoc || !Array.isArray(teamDoc.members) || teamDoc.members.length === 0) return false;
  const needsAssignment = teamDoc.members.some((m) => m && !String(m.memberId || '').trim());
  if (!needsAssignment) return false;

  let rsvpDoc = existingRsvp;
  if (!rsvpDoc && teamDoc._id && typeof RSVPRecord.findOne === 'function') {
    try {
      rsvpDoc = await RSVPRecord.findOne({ registrationId: teamDoc._id }).lean();
    } catch {
      rsvpDoc = null;
    }
  }

  const rsvpMembers = Array.isArray(rsvpDoc?.participantResponses)
    ? rsvpDoc.participantResponses.filter((p) => p && p.participantRole === 'member' && p.participantId)
    : [];
  const usedIds = new Set(
    teamDoc.members.map((m) => String(m?.memberId || '').trim()).filter(Boolean)
  );

  let dirty = false;
  teamDoc.members.forEach((m, idx) => {
    if (!m || String(m.memberId || '').trim()) return;

    const mEmail = String(m.email || '').trim().toLowerCase();
    const matchedRsvp =
      rsvpMembers.find(
        (p) =>
          p.participantId &&
          !usedIds.has(p.participantId) &&
          String(p.currentMemberSnapshot?.email || '').trim().toLowerCase() === mEmail &&
          mEmail
      ) ||
      (rsvpMembers[idx] && !usedIds.has(rsvpMembers[idx].participantId) ? rsvpMembers[idx] : null);

    let assignedId = '';
    if (matchedRsvp?.participantId && /^MBR-/i.test(matchedRsvp.participantId)) {
      assignedId = matchedRsvp.participantId;
    } else if (m._id) {
      assignedId = `MBR-${String(m._id).slice(-12).toUpperCase()}`;
    } else {
      assignedId = EventTeam.generateMemberId();
    }

    m.memberId = assignedId;
    usedIds.add(assignedId);
    dirty = true;
  });

  if (dirty) {
    if (typeof teamDoc.markModified === 'function') {
      teamDoc.markModified('members');
    }
    if (typeof teamDoc.save === 'function') {
      await teamDoc.save();
    } else if (teamDoc._id) {
      await EventTeam.updateOne({ _id: teamDoc._id }, { $set: { members: teamDoc.members } });
    }
  }
  return dirty;
}

/**
 * Find or lazily provision a StudentAccount for a registered Team Leader email.
 * Never resets passwordHash or mustChangePassword on existing accounts when adding new events.
 */
async function ensureStudentAccountForTeam(teamDoc) {
  const normalizedEmail = String(teamDoc?.leader?.email || '').trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error('Cannot provision student account without leader email');
  }

  let account = await StudentAccount.findOne({ email: normalizedEmail });
  let isNewAccount = false;

  if (!account) {
    try {
      account = await StudentAccount.create({
        email: normalizedEmail,
        passwordHash: StudentAccount.hashPassword(StudentAccount.DEFAULT_TEMP_PASSWORD),
        authorizedRegistrationIds: [teamDoc._id],
        mustChangePassword: true,
        emailVerifiedAt: null,
        passwordChangedAt: null,
        tokenVersion: 0,
        accountStatus: 'active'
      });
      isNewAccount = true;
    } catch (err) {
      if (err?.code === 11000) {
        account = await StudentAccount.findOneAndUpdate(
          { email: normalizedEmail },
          { $addToSet: { authorizedRegistrationIds: teamDoc._id } },
          { new: true }
        );
        isNewAccount = false;
      } else {
        throw err;
      }
    }
  } else {
    account = await StudentAccount.findOneAndUpdate(
      { _id: account._id },
      { $addToSet: { authorizedRegistrationIds: teamDoc._id } },
      { new: true }
    );
  }

  if (teamDoc._id && (!teamDoc.studentAccountId || String(teamDoc.studentAccountId) !== String(account._id))) {
    await EventTeam.updateOne(
      { _id: teamDoc._id },
      { $set: { studentAccountId: account._id } }
    );
    teamDoc.studentAccountId = account._id;
  }

  return { account, isNewAccount };
}

/**
 * Ensure an authoritative 1-to-1 RSVPRecord exists for a registration without resetting completed submissions.
 */
async function ensureRsvpRecordForTeam(teamDoc, studentAccountId = null) {
  if (!teamDoc?._id) return null;

  const existing = await RSVPRecord.findOne({ registrationId: teamDoc._id });
  if (existing) {
    let dirty = false;
    if (studentAccountId && !existing.studentAccountId) {
      existing.studentAccountId = studentAccountId;
      dirty = true;
    }
    if (!existing.initialSubmittedAt && syncRsvpRosterWithTeam(existing, teamDoc)) {
      dirty = true;
    }
    if (dirty) {
      await existing.save();
    }
    return existing;
  }

  const initialParticipants = buildInitialParticipantResponses(teamDoc);

  try {
    return await RSVPRecord.create({
      registrationId: teamDoc._id,
      eventId: teamDoc.event,
      teamId: teamDoc.teamId,
      studentAccountId: studentAccountId || teamDoc.studentAccountId || null,
      participantResponses: initialParticipants,
      status: 'not_initiated',
      eligibilityStatus: 'pending_evaluation',
      confirmedParticipantCount: 0,
      notAttendingCount: 0,
      replacementCount: 0,
      currentRound: 0,
      version: 1
    });
  } catch (err) {
    if (err?.code === 11000) {
      return RSVPRecord.findOne({ registrationId: teamDoc._id });
    }
    throw err;
  }
}

/**
 * Sync authorized registration IDs for an existing StudentAccount against all EventTeam docs
 * matching that leader email so legacy registrations are automatically linked.
 */
async function syncAuthorizedRegistrationsForEmail(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return null;

  const teams = await EventTeam.find({ 'leader.email': cleanEmail });
  if (!teams.length) return null;

  let account = null;
  let created = false;
  for (const team of teams) {
    await ensureTeamMembersHaveStableIds(team);
    const res = await ensureStudentAccountForTeam(team);
    account = res.account;
    if (res.isNewAccount) created = true;
    await ensureRsvpRecordForTeam(team, account._id);
  }

  return { account, created, teamsCount: teams.length };
}

/**
 * Idempotent full-database migration helper for existing registrations.
 */
async function backfillAllStudentAccounts() {
  const teams = await EventTeam.find({});
  let accountsCreated = 0;
  let teamsLinked = 0;
  let rsvpsInitialized = 0;

  for (const team of teams) {
    await ensureTeamMembersHaveStableIds(team);
    const { account, isNewAccount } = await ensureStudentAccountForTeam(team);
    if (isNewAccount) accountsCreated += 1;
    teamsLinked += 1;

    const existingRsvp = await RSVPRecord.exists({ registrationId: team._id });
    if (!existingRsvp) {
      await ensureRsvpRecordForTeam(team, account._id);
      rsvpsInitialized += 1;
    }
  }

  return {
    totalTeamsScanned: teams.length,
    accountsCreated,
    teamsLinked,
    rsvpsInitialized
  };
}

module.exports = {
  ensureTeamMembersHaveStableIds,
  ensureStudentAccountForTeam,
  ensureRsvpRecordForTeam,
  syncAuthorizedRegistrationsForEmail,
  backfillAllStudentAccounts
};
