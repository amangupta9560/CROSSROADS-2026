const EventTeam = require('../models/EventTeam');
const RSVPRecord = require('../models/RSVPRecord');
const { getEventDisplay, EVENT_SIZE_LIMITS } = require('./mailer');
const { ensureTeamMembersHaveStableIds, ensureRsvpRecordForTeam } = require('./studentProvisioning');

const isSoloEventId = (eventId) => {
  const limits = EVENT_SIZE_LIMITS[eventId];
  return Array.isArray(limits) && limits[1] === 1;
};

/**
 * Resolve confirmed participant list for a single registration under Option B (RSVP-Confirmed).
 * Strictly excludes will_not_attend, pending/unsubmitted, removed/replaced former members, and rejected teams.
 */
const extractConfirmedParticipantsFromRsvp = (team, rsvp) => {
  if (!team || !rsvp || !rsvp.initialSubmittedAt) return [];
  if (team.status === 'rejected') return [];

  const responses = Array.isArray(rsvp.participantResponses) ? rsvp.participantResponses : [];
  const solo = isSoloEventId(team.event);

  return responses
    .filter((p) => p.attendanceStatus === 'will_attend')
    .map((p) => {
      const snap = p.currentMemberSnapshot || {};
      const roleLabel =
        p.participantRole === 'solo'
          ? 'Solo Participant'
          : p.participantRole === 'leader'
            ? 'Leader'
            : p.replacementStatus === 'replaced'
              ? 'Member (Replaced In)'
              : 'Member';
      return {
        participantId: p.participantId,
        name: snap.name || (p.participantRole === 'leader' || p.participantRole === 'solo' ? team.leader?.name : 'Participant'),
        email: snap.email || (p.participantRole === 'leader' || p.participantRole === 'solo' ? team.leader?.email : ''),
        mobile: snap.mobile || (p.participantRole === 'leader' || p.participantRole === 'solo' ? team.leader?.mobile || team.leader?.whatsapp : '-'),
        college: snap.college || team.college || '-',
        course: snap.course || team.course || '',
        year: snap.year || team.year || '',
        role: solo ? 'Solo' : roleLabel,
        isLeader: p.participantRole === 'leader' || p.participantRole === 'solo',
        replacementStatus: p.replacementStatus || 'none'
      };
    });
};

/**
 * Build Option A (Complete Registration) or Option B (RSVP-Confirmed) attendance dataset consistently
 * across PDF sheets, Excel attendance sheets, snapshots, and Admin/Coordinator portals.
 */
const buildAttendanceDataset = async ({
  eventId = null,
  query = null,
  datasetMode = 'complete',
  activeSnapshot = null
}) => {
  if (datasetMode === 'rsvp_confirmed' && activeSnapshot && activeSnapshot.snapshotStatus === 'active') {
    const snapTeams = Array.isArray(activeSnapshot.confirmedParticipantData)
      ? activeSnapshot.confirmedParticipantData
      : [];
    return {
      datasetMode: 'rsvp_confirmed',
      teams: snapTeams,
      flaggedTeams: [],
      flaggedTeamCount: activeSnapshot.flaggedTeamCount || 0,
      snapshotVersion: activeSnapshot.snapshotVersion,
      snapshotGeneratedAt: activeSnapshot.generatedAt,
      totalConfirmedParticipants: snapTeams.reduce(
        (acc, t) => acc + (Array.isArray(t.confirmedParticipants) ? t.confirmedParticipants.length : 0),
        0
      )
    };
  }

  const baseQuery = query ? { ...query } : {};
  if (eventId && !baseQuery.event) baseQuery.event = eventId;

  // Always exclude rejected registrations from active attendance sheets unless caller explicitly filtered status=rejected
  if (!baseQuery.status) {
    baseQuery.status = { $ne: 'rejected' };
  }

  const teams = await EventTeam.find(baseQuery)
    .sort({ teamId: 1, appliedAt: 1 })
    .select('teamId teamName leader college course branch year event teamSize members status appliedAt')
    .lean();

  if (datasetMode !== 'rsvp_confirmed') {
    const enrichedComplete = teams.map((t) => {
      const solo = isSoloEventId(t.event);
      const participants = [
        {
          participantId: 'LEADER',
          name: t.leader?.name || 'Participant',
          email: t.leader?.email || '',
          mobile: t.leader?.mobile || t.leader?.whatsapp || '-',
          college: t.college || '-',
          course: t.course || '',
          year: t.year || '',
          role: solo ? 'Solo' : 'Leader',
          isLeader: true,
          replacementStatus: 'none'
        },
        ...(!solo && Array.isArray(t.members)
          ? t.members.map((m) => ({
              participantId: m.memberId || m._id?.toString?.() || '',
              name: m.name || 'Member',
              email: m.email || '',
              mobile: m.mobile || '-',
              college: m.college || t.college || '-',
              course: m.course || t.course || '',
              year: m.year || t.year || '',
              role: 'Member',
              isLeader: false,
              replacementStatus: 'none'
            }))
          : [])
      ];
      return {
        ...t,
        confirmedParticipants: participants
      };
    });

    return {
      datasetMode: 'complete',
      teams: enrichedComplete,
      flaggedTeams: [],
      flaggedTeamCount: 0,
      snapshotVersion: null,
      snapshotGeneratedAt: new Date(),
      totalConfirmedParticipants: enrichedComplete.reduce(
        (acc, t) => acc + t.confirmedParticipants.length,
        0
      )
    };
  }

  const teamIds = teams.map((t) => t._id);
  const rsvps = await RSVPRecord.find({ registrationId: { $in: teamIds } }).lean();
  const rsvpMap = new Map(rsvps.map((r) => [r.registrationId.toString(), r]));

  const confirmedTeams = [];
  const flaggedTeams = [];

  for (const t of teams) {
    const rsvp = rsvpMap.get(t._id.toString());
    if (!rsvp || !rsvp.initialSubmittedAt) continue;

    if (rsvp.eligibilityStatus === 'requires_admin_review' || rsvp.eligibilityStatus === 'ineligible') {
      flaggedTeams.push({
        _id: t._id.toString(),
        teamId: t.teamId,
        teamName: t.teamName,
        event: t.event,
        eventName: getEventDisplay(t.event),
        leader: t.leader,
        eligibilityStatus: rsvp.eligibilityStatus,
        adminReviewReasons: rsvp.adminReviewReasons || [],
        confirmedParticipantCount: rsvp.confirmedParticipantCount || 0
      });
      continue;
    }

    const confirmedParticipants = extractConfirmedParticipantsFromRsvp(t, rsvp);
    if (confirmedParticipants.length === 0) continue;

    confirmedTeams.push({
      _id: t._id.toString(),
      teamId: t.teamId,
      teamName: t.teamName,
      college: t.college,
      course: t.course || '',
      branch: t.branch,
      year: t.year,
      event: t.event,
      teamSize: confirmedParticipants.length,
      leader: t.leader,
      members: t.members,
      status: t.status,
      confirmedParticipants
    });
  }

  return {
    datasetMode: 'rsvp_confirmed',
    teams: confirmedTeams,
    flaggedTeams,
    flaggedTeamCount: flaggedTeams.length,
    snapshotVersion: null,
    snapshotGeneratedAt: new Date(),
    totalConfirmedParticipants: confirmedTeams.reduce(
      (acc, t) => acc + t.confirmedParticipants.length,
      0
    )
  };
};

/**
 * Load unified team + RSVP rows with ensured RSVPRecord baselines for Admin & Coordinator dashboards.
 */
const loadEnrichedRsvpRows = async ({ teams = [], ensureBaseline = false }) => {
  if (!Array.isArray(teams) || teams.length === 0) return [];
  const ids = teams.map((t) => t._id);
  const existingRsvps = await RSVPRecord.find({ registrationId: { $in: ids } }).lean();
  const rsvpMap = new Map(existingRsvps.map((r) => [r.registrationId.toString(), r]));

  const rows = [];
  for (const t of teams) {
    let rsvp = rsvpMap.get(t._id.toString()) || null;
    if (!rsvp && ensureBaseline) {
      await ensureTeamMembersHaveStableIds(t);
      const created = await ensureRsvpRecordForTeam(t, t.studentAccountId || null);
      rsvp = created?.toObject ? created.toObject() : created;
    }
    rows.push({ team: t, rsvp });
  }
  return rows;
};

module.exports = {
  buildAttendanceDataset,
  extractConfirmedParticipantsFromRsvp,
  loadEnrichedRsvpRows
};
