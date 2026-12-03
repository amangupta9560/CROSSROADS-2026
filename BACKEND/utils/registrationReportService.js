const {
  BRAND_NAME,
  THEME_TAGLINE,
  IDENTITY,
  EVENT_DISPLAY_NAMES,
  getEventDisplay,
  escapeHtml,
  buildResponsiveEmailDocument
} = require('./mailer');
const { TECHNICAL_EVENTS, getIstTodayRange } = require('./queryBuilder');

const isHietCollege = (collegeName = '') => /hi-?tech|hiet/i.test(String(collegeName || ''));

const getTeamStudentCount = (team) =>
  Number(team?.teamSize) || 1 + (Array.isArray(team?.members) ? team.members.length : 0);

const getNormalizedStatus = (status) => {
  const raw = String(status || 'pending').toLowerCase();
  if (raw === 'verified') return 'verified';
  if (raw === 'checked-in') return 'checkedIn';
  if (raw === 'rejected') return 'rejected';
  return 'pending';
};

const createEmptyStatusCounts = () => ({
  pending: 0,
  verified: 0,
  checkedIn: 0,
  rejected: 0,
  exported: 0
});

const YEAR_SORT_ORDER = ['1st year', '2nd year', '3rd year', '4th year', '5th year'];

/**
 * Compute comprehensive Fest, Event-Wise, College-Wise, Branch-Wise, and Year-Wise analytics
 * from a fetched list of EventTeam documents for Admin Dashboard emails & Excel workbooks.
 */
const computeDetailedMeetingStats = (teams = [], { includeAllCatalogEvents = false } = {}) => {
  const { start: todayStart, end: todayEnd } = getIstTodayRange();
  const safeTeams = Array.isArray(teams) ? teams : [];

  let totalStudents = 0;
  let todayTeams = 0;
  let todayStudents = 0;
  let technicalTeams = 0;
  let technicalStudents = 0;
  let culturalTeams = 0;
  let culturalStudents = 0;
  let soloTeams = 0;
  let groupTeams = 0;
  let hietTeams = 0;
  let hietStudents = 0;
  let outsideTeams = 0;
  let outsideStudents = 0;

  const statusBreakdown = createEmptyStatusCounts();
  const uniqueEmails = new Set();
  const hietCollegesSet = new Set();
  const outsideCollegesSet = new Set();

  const eventMap = new Map();
  const collegeMap = new Map();
  const branchMap = new Map();
  const yearMap = new Map();

  const ensureEventBucket = (evKey) => {
    if (!eventMap.has(evKey)) {
      eventMap.set(evKey, {
        _id: evKey,
        event: evKey,
        eventName: getEventDisplay(evKey),
        track: TECHNICAL_EVENTS.includes(evKey) ? 'Technical' : 'Cultural',
        count: 0,
        teamsCount: 0,
        participants: 0,
        studentsCount: 0,
        soloCount: 0,
        groupCount: 0,
        hietTeams: 0,
        hietStudents: 0,
        outsideTeams: 0,
        outsideStudents: 0,
        todayTeams: 0,
        todayStudents: 0,
        statusBreakdown: createEmptyStatusCounts(),
        collegesSet: new Set(),
        collegeMap: new Map(),
        branchMap: new Map()
      });
    }
    return eventMap.get(evKey);
  };

  if (includeAllCatalogEvents) {
    Object.keys(EVENT_DISPLAY_NAMES).forEach((evKey) => ensureEventBucket(evKey));
  }

  safeTeams.forEach((team) => {
    const size = getTeamStudentCount(team);
    const isHiet = isHietCollege(team.college);
    const collegeLabel = (team.college || 'Unspecified').trim() || 'Unspecified';
    const collegeKey = collegeLabel.toLowerCase();
    const branchLabel = (team.branch || 'Unspecified').trim() || 'Unspecified';
    const yearLabel = (team.year || 'Unspecified').trim() || 'Unspecified';
    const evKey = team.event || 'unknown';
    const statusKey = getNormalizedStatus(team.status);

    totalStudents += size;
    statusBreakdown[statusKey] = (statusBreakdown[statusKey] || 0) + 1;
    if (team.exported) statusBreakdown.exported += 1;

    if (size === 1) soloTeams += 1;
    else groupTeams += 1;

    if (isHiet) {
      hietTeams += 1;
      hietStudents += size;
      hietCollegesSet.add(collegeKey);
    } else {
      outsideTeams += 1;
      outsideStudents += size;
      outsideCollegesSet.add(collegeKey);
    }

    const applied = team.appliedAt ? new Date(team.appliedAt) : null;
    const isToday = Boolean(applied && applied >= todayStart && applied < todayEnd);
    if (isToday) {
      todayTeams += 1;
      todayStudents += size;
    }

    const isTech = TECHNICAL_EVENTS.includes(evKey);
    if (isTech) {
      technicalTeams += 1;
      technicalStudents += size;
    } else {
      culturalTeams += 1;
      culturalStudents += size;
    }

    if (team.leader?.email) {
      uniqueEmails.add(String(team.leader.email).trim().toLowerCase());
    }
    if (Array.isArray(team.members)) {
      team.members.forEach((m) => {
        if (m?.email) uniqueEmails.add(String(m.email).trim().toLowerCase());
      });
    }

    // Event-wise aggregation
    const ev = ensureEventBucket(evKey);
    ev.count += 1;
    ev.teamsCount += 1;
    ev.participants += size;
    ev.studentsCount += size;
    if (size === 1) ev.soloCount += 1;
    else ev.groupCount += 1;
    if (isHiet) {
      ev.hietTeams += 1;
      ev.hietStudents += size;
    } else {
      ev.outsideTeams += 1;
      ev.outsideStudents += size;
    }
    if (isToday) {
      ev.todayTeams += 1;
      ev.todayStudents += size;
    }
    ev.statusBreakdown[statusKey] = (ev.statusBreakdown[statusKey] || 0) + 1;
    ev.collegesSet.add(collegeKey);

    if (!ev.collegeMap.has(collegeKey)) {
      ev.collegeMap.set(collegeKey, {
        college: collegeLabel,
        isHiet,
        teamsCount: 0,
        soloCount: 0,
        groupCount: 0,
        studentsCount: 0,
        branchesSet: new Set(),
        teamIds: []
      });
    }
    const evCol = ev.collegeMap.get(collegeKey);
    evCol.teamsCount += 1;
    evCol.studentsCount += size;
    if (size === 1) evCol.soloCount += 1;
    else evCol.groupCount += 1;
    evCol.branchesSet.add(branchLabel);
    if (team.teamId) evCol.teamIds.push(team.teamId);

    const branchKey = branchLabel.toLowerCase();
    if (!ev.branchMap.has(branchKey)) {
      ev.branchMap.set(branchKey, { branch: branchLabel, teamsCount: 0, studentsCount: 0 });
    }
    const evBranch = ev.branchMap.get(branchKey);
    evBranch.teamsCount += 1;
    evBranch.studentsCount += size;

    // Overall college-wise aggregation
    if (!collegeMap.has(collegeKey)) {
      collegeMap.set(collegeKey, {
        _id: collegeLabel,
        college: collegeLabel,
        isHiet,
        count: 0,
        teamsCount: 0,
        soloCount: 0,
        groupCount: 0,
        studentsCount: 0,
        todayTeams: 0,
        todayStudents: 0,
        eventsSet: new Set(),
        eventBreakdown: {},
        eventDetailsMap: new Map()
      });
    }
    const col = collegeMap.get(collegeKey);
    col.count += 1;
    col.teamsCount += 1;
    col.studentsCount += size;
    if (size === 1) col.soloCount += 1;
    else col.groupCount += 1;
    if (isToday) {
      col.todayTeams += 1;
      col.todayStudents += size;
    }
    const evDisplayName = getEventDisplay(evKey);
    col.eventsSet.add(evDisplayName);
    col.eventBreakdown[evKey] = (col.eventBreakdown[evKey] || 0) + size;
    if (!col.eventDetailsMap.has(evKey)) {
      col.eventDetailsMap.set(evKey, {
        event: evKey,
        eventName: evDisplayName,
        teamsCount: 0,
        studentsCount: 0
      });
    }
    const colEvDetail = col.eventDetailsMap.get(evKey);
    colEvDetail.teamsCount += 1;
    colEvDetail.studentsCount += size;

    // Overall branch-wise aggregation
    if (!branchMap.has(branchKey)) {
      branchMap.set(branchKey, { branch: branchLabel, teamsCount: 0, studentsCount: 0 });
    }
    const br = branchMap.get(branchKey);
    br.teamsCount += 1;
    br.studentsCount += size;

    // Overall year-wise aggregation
    const yearKey = yearLabel.toLowerCase();
    if (!yearMap.has(yearKey)) {
      yearMap.set(yearKey, { year: yearLabel, teamsCount: 0, studentsCount: 0 });
    }
    const yr = yearMap.get(yearKey);
    yr.teamsCount += 1;
    yr.studentsCount += size;
  });

  const eventWise = Array.from(eventMap.values())
    .map((ev) => ({
      _id: ev._id,
      event: ev.event,
      eventName: ev.eventName,
      track: ev.track,
      count: ev.count,
      teamsCount: ev.teamsCount,
      participants: ev.participants,
      studentsCount: ev.studentsCount,
      collegesCount: ev.collegesSet.size,
      soloCount: ev.soloCount,
      groupCount: ev.groupCount,
      hietTeams: ev.hietTeams,
      hietStudents: ev.hietStudents,
      outsideTeams: ev.outsideTeams,
      outsideStudents: ev.outsideStudents,
      todayTeams: ev.todayTeams,
      todayStudents: ev.todayStudents,
      statusBreakdown: ev.statusBreakdown,
      collegeBreakdown: Array.from(ev.collegeMap.values())
        .map((c) => ({
          college: c.college,
          isHiet: c.isHiet,
          teamsCount: c.teamsCount,
          soloCount: c.soloCount,
          groupCount: c.groupCount,
          studentsCount: c.studentsCount,
          branches: Array.from(c.branchesSet),
          teamIds: c.teamIds
        }))
        .sort((a, b) => b.studentsCount - a.studentsCount || b.teamsCount - a.teamsCount),
      branchBreakdown: Array.from(ev.branchMap.values()).sort(
        (a, b) => b.studentsCount - a.studentsCount || b.teamsCount - a.teamsCount
      )
    }))
    .sort(
      (a, b) =>
        b.teamsCount - a.teamsCount ||
        b.studentsCount - a.studentsCount ||
        a.eventName.localeCompare(b.eventName)
    );

  const allColleges = Array.from(collegeMap.values())
    .map((c) => ({
      _id: c._id,
      college: c.college,
      isHiet: c.isHiet,
      count: c.count,
      teamsCount: c.teamsCount,
      soloCount: c.soloCount,
      groupCount: c.groupCount,
      studentsCount: c.studentsCount,
      todayTeams: c.todayTeams,
      todayStudents: c.todayStudents,
      eventsCount: c.eventsSet.size,
      events: Array.from(c.eventsSet),
      eventBreakdown: c.eventBreakdown,
      eventDetails: Array.from(c.eventDetailsMap.values()).sort(
        (a, b) => b.teamsCount - a.teamsCount || b.studentsCount - a.studentsCount
      )
    }))
    .sort((a, b) => b.studentsCount - a.studentsCount || b.teamsCount - a.teamsCount);

  const branchWise = Array.from(branchMap.values()).sort(
    (a, b) => b.studentsCount - a.studentsCount || b.teamsCount - a.teamsCount
  );

  const yearWise = Array.from(yearMap.values()).sort((a, b) => {
    const idxA = YEAR_SORT_ORDER.indexOf(a.year.toLowerCase());
    const idxB = YEAR_SORT_ORDER.indexOf(b.year.toLowerCase());
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.year.localeCompare(b.year);
  });

  const activeEventsCount = eventWise.filter((ev) => ev.teamsCount > 0).length;

  return {
    total: safeTeams.length,
    totalTeams: safeTeams.length,
    totalParticipants: totalStudents,
    totalStudents,
    uniqueStudentsCount: uniqueEmails.size,
    totalColleges: allColleges.length,
    hietCollegesCount: hietCollegesSet.size,
    outsideCollegesCount: outsideCollegesSet.size,
    activeEventsCount,
    totalCatalogEvents: Object.keys(EVENT_DISPLAY_NAMES).length,
    soloTeams,
    groupTeams,
    hietTeams,
    hietStudents,
    outsideTeams,
    outsideStudents,
    today: todayTeams,
    todayTeams,
    todayParticipants: todayStudents,
    todayStudents,
    technicalCount: technicalTeams,
    technicalTeams,
    technicalStudents,
    culturalCount: culturalTeams,
    culturalTeams,
    culturalStudents,
    statusBreakdown,
    eventWise,
    collegeWise: allColleges.slice(0, 8),
    allColleges,
    branchWise,
    yearWise
  };
};

/**
 * Build the complete executive & meeting-ready responsive HTML email body matching CROSSROADS 2k27's
 * Sunstone/Navy global email template pattern (`buildResponsiveEmailDocument`).
 */
const buildDetailedReportEmailHtml = ({
  teams = [],
  stats,
  badgeText = 'OFFICIAL EXECUTIVE MEETING DOSSIER',
  salutation = 'Respected Director Sir, HOD & Core Committee,',
  scopeLabel = 'All Events & Colleges',
  remarks = '',
  reportType = 'director_meeting_dossier',
  scheduleSlotLabel = '',
  attachExcel = true,
  includeRosterTable = true,
  includeEventWiseDetails = true,
  isSpecificEvent = false
}) => {
  const computedStats =
    stats || computeDetailedMeetingStats(teams, { includeAllCatalogEvents: !isSpecificEvent });
  const istNowLabel = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const activeEvents = computedStats.eventWise.filter((ev) => ev.teamsCount > 0);
  const zeroEvents = computedStats.eventWise.filter((ev) => ev.teamsCount === 0);

  const eventSummaryRowsHtml = computedStats.eventWise
    .map((ev) => {
      const pct =
        computedStats.totalTeams > 0
          ? Math.round((ev.teamsCount / computedStats.totalTeams) * 100)
          : 0;
      const isZero = ev.teamsCount === 0;
      return `
        <tr style="${isZero ? 'background:#fafafa; color:#94a3b8;' : ''}">
          <td style="padding:8px 9px; border-bottom:1px solid #e2e8f0; font-weight:700; color:${isZero ? '#64748b' : '#0f172a'}; font-size:12.5px;">
            ${escapeHtml(ev.eventName)}
            <div style="font-size:10.5px; font-weight:600; color:${ev.track === 'Technical' ? '#1d4ed8' : '#b45309'};">${escapeHtml(ev.track)}</div>
          </td>
          <td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-weight:800; color:${isZero ? '#94a3b8' : '#1d4ed8'}; font-size:12.5px;">
            ${ev.teamsCount}
            ${!isZero ? `<div style="font-size:10px; font-weight:500; color:#64748b;">${ev.soloCount}S / ${ev.groupCount}G</div>` : ''}
          </td>
          <td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-weight:800; color:${isZero ? '#94a3b8' : '#006064'}; font-size:12.5px;">
            ${ev.studentsCount}
          </td>
          <td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-weight:700; color:${isZero ? '#94a3b8' : '#b45309'}; font-size:12px;">
            ${ev.collegesCount}
          </td>
          <td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-size:11px; color:#334155;">
            ${isZero ? '—' : `H: <strong>${ev.hietTeams}T</strong> (${ev.hietStudents})<br/>Ext: <strong>${ev.outsideTeams}T</strong> (${ev.outsideStudents})`}
          </td>
          <td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-size:11.5px; font-weight:700; color:${ev.todayTeams > 0 ? '#047857' : '#94a3b8'};">
            ${ev.todayTeams > 0 ? `+${ev.todayTeams}T (${ev.todayStudents}S)` : '0'}
          </td>
          <td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; text-align:center; color:#475569; font-size:11.5px;">
            ${pct}%
          </td>
        </tr>
      `;
    })
    .join('');

  const collegeSlice = computedStats.allColleges.slice(0, 60);
  const remainingColleges = computedStats.allColleges.length - collegeSlice.length;

  const collegeRowsHtml = collegeSlice
    .map((col, idx) => {
      const evSummary = (col.eventDetails || [])
        .map((d) => `${d.eventName}: ${d.teamsCount}T (${d.studentsCount}S)`)
        .join(', ');
      return `
        <tr>
          <td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; text-align:center; color:#64748b; font-size:11.5px;">${idx + 1}</td>
          <td style="padding:8px 9px; border-bottom:1px solid #e2e8f0; color:#0f172a; font-weight:700; font-size:12px;">
            ${escapeHtml(col.college)}
            <span style="display:inline-block; margin-left:4px; padding:1px 5px; border-radius:3px; font-size:9.5px; font-weight:700; ${col.isHiet ? 'background:#e0f2fe; color:#0369a1;' : 'background:#fef3c7; color:#92400e;'}">
              ${col.isHiet ? 'HIET' : 'OUTSIDE'}
            </span>
          </td>
          <td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-weight:800; color:#1d4ed8; font-size:12.5px;">
            ${col.teamsCount}
            <div style="font-size:10px; font-weight:500; color:#64748b;">${col.soloCount}S / ${col.groupCount}G</div>
          </td>
          <td style="padding:8px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-weight:800; color:#006064; font-size:12.5px;">${col.studentsCount}</td>
          <td style="padding:8px 9px; border-bottom:1px solid #e2e8f0; color:#334155; font-size:11px; line-height:1.45;">
            <strong style="color:#223668;">${col.eventsCount} Event${col.eventsCount === 1 ? '' : 's'}:</strong> ${escapeHtml(evSummary)}
          </td>
        </tr>
      `;
    })
    .join('');

  const eventDeepDiveHtml =
    includeEventWiseDetails && reportType !== 'college_digest' && activeEvents.length > 0
      ? `
        <div style="margin:0 0 22px;">
          <h3 style="margin:0 0 10px; font-size:14px; color:#223668; border-bottom:2px solid #223668; padding-bottom:5px; text-transform:uppercase;">
            Event-Wise Complete Meeting Dossier (College &amp; Headcount Split per Event)
          </h3>
          ${activeEvents
            .map((ev) => {
              const colSubRows = (ev.collegeBreakdown || [])
                .map(
                  (c, idx) => `
                  <tr>
                    <td style="padding:6px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-size:11px; color:#64748b;">${idx + 1}</td>
                    <td style="padding:6px 8px; border-bottom:1px solid #e2e8f0; font-size:11.5px; font-weight:600; color:#0f172a;">
                      ${escapeHtml(c.college)}
                      <span style="font-size:9.5px; color:${c.isHiet ? '#0369a1' : '#b45309'}; font-weight:700;">[${c.isHiet ? 'HIET' : 'EXT'}]</span>
                    </td>
                    <td style="padding:6px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-size:11.5px; font-weight:700; color:#1d4ed8;">${c.teamsCount} (${c.soloCount}S/${c.groupCount}G)</td>
                    <td style="padding:6px 6px; border-bottom:1px solid #e2e8f0; text-align:center; font-size:11.5px; font-weight:700; color:#006064;">${c.studentsCount}</td>
                    <td style="padding:6px 8px; border-bottom:1px solid #e2e8f0; font-size:11px; color:#475569;">${escapeHtml((c.branches || []).join(', '))}</td>
                  </tr>
                `
                )
                .join('');

              const sb = ev.statusBreakdown || {};
              return `
                <div style="margin:0 0 14px; border:1px solid #cbd5e1; border-radius:8px; overflow:hidden; background:#ffffff;">
                  <div style="padding:10px 12px; background:#1e3a8a; color:#ffffff;">
                    <div style="font-size:13.5px; font-weight:800; color:#dec8a0;">
                      ${escapeHtml(ev.eventName)}
                      <span style="font-size:10.5px; color:#e2e8f0; font-weight:600; margin-left:6px;">(${escapeHtml(ev.track)} Track)</span>
                    </div>
                    <div style="font-size:11.5px; color:#ffffff; margin-top:4px; line-height:1.5;">
                      <strong>Teams:</strong> ${ev.teamsCount} (${ev.soloCount} Solo, ${ev.groupCount} Group)
                      &nbsp;&bull;&nbsp; <strong>Students:</strong> ${ev.studentsCount}
                      &nbsp;&bull;&nbsp; <strong>Colleges:</strong> ${ev.collegesCount}
                      &nbsp;&bull;&nbsp; <strong>Today:</strong> +${ev.todayTeams}T (${ev.todayStudents}S)
                    </div>
                    <div style="font-size:10.5px; color:#cbd5e1; margin-top:2px;">
                      HIET: ${ev.hietTeams} Teams (${ev.hietStudents} Students) &nbsp;|&nbsp;
                      Outside: ${ev.outsideTeams} Teams (${ev.outsideStudents} Students) &nbsp;|&nbsp;
                      Verified: ${sb.verified || 0} &bull; Checked-In: ${sb.checkedIn || 0} &bull; Pending: ${sb.pending || 0}
                    </div>
                  </div>
                  <div style="width:100%; overflow-x:auto;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; background:#ffffff;">
                      <thead>
                        <tr style="background:#f1f5f9; color:#223668; text-align:left;">
                          <th style="padding:6px; font-size:10.5px; text-align:center;">#</th>
                          <th style="padding:6px 8px; font-size:10.5px;">Participating College</th>
                          <th style="padding:6px; font-size:10.5px; text-align:center;">Teams (S/G)</th>
                          <th style="padding:6px; font-size:10.5px; text-align:center;">Students</th>
                          <th style="padding:6px 8px; font-size:10.5px;">Branches</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${colSubRows}
                      </tbody>
                    </table>
                  </div>
                </div>
              `;
            })
            .join('')}
          ${zeroEvents.length > 0 ? `
            <div style="padding:10px 12px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:6px; font-size:11.5px; color:#475569;">
              <strong style="color:#223668;">Events Currently at 0 Registrations (${zeroEvents.length}):</strong>
              ${escapeHtml(zeroEvents.map((z) => z.eventName).join(', '))}
            </div>
          ` : ''}
        </div>
      `
      : '';

  const branchSummaryText = (computedStats.branchWise || [])
    .slice(0, 12)
    .map((b) => `${escapeHtml(b.branch)}: <strong>${b.teamsCount}T / ${b.studentsCount}S</strong>`)
    .join(' &nbsp;&bull;&nbsp; ');

  const yearSummaryText = (computedStats.yearWise || [])
    .map((y) => `${escapeHtml(y.year)}: <strong>${y.teamsCount}T / ${y.studentsCount}S</strong>`)
    .join(' &nbsp;&bull;&nbsp; ');

  const shouldRenderRoster =
    teams.length > 0 &&
    (isSpecificEvent || reportType === 'event_roster' || reportType === 'today_snapshot' || includeRosterTable);
  const rosterCap = isSpecificEvent ? 120 : 60;
  const rosterSlice = teams.slice(0, rosterCap);
  const rosterTruncated = teams.length - rosterSlice.length;

  const rosterRowsHtml = rosterSlice
    .map((t) => {
      const membersText = (t.members || []).map((m) => `${m.name} (${m.email})`).join(', ');
      return `
        <tr>
          <td style="padding:7px; border-bottom:1px solid #e2e8f0; font-family:monospace; font-size:11px; color:#1e3a8a; font-weight:700;">${escapeHtml(t.teamId)}</td>
          <td style="padding:7px; border-bottom:1px solid #e2e8f0; font-size:12px; font-weight:600; color:#0f172a;">
            ${escapeHtml(t.teamName)}
            <div style="font-size:10.5px; color:#0284c7; font-weight:600;">${escapeHtml(getEventDisplay(t.event))}</div>
          </td>
          <td style="padding:7px; border-bottom:1px solid #e2e8f0; font-size:11.5px; color:#334155;">
            <strong>${escapeHtml(t.leader?.name)}</strong><br />
            <span style="color:#64748b; font-size:10.5px;">${escapeHtml(t.leader?.email)} &bull; ${escapeHtml(t.leader?.mobile)}</span>
          </td>
          <td style="padding:7px; border-bottom:1px solid #e2e8f0; font-size:11.5px; color:#334155;">
            ${escapeHtml(t.college)}<br />
            <span style="color:#64748b; font-size:10.5px;">${escapeHtml(t.branch)} &bull; ${escapeHtml(t.year)}</span>
          </td>
          <td style="padding:7px; border-bottom:1px solid #e2e8f0; text-align:center; font-weight:700; color:#047857; font-size:12px;">
            ${t.teamSize || 1}
            ${membersText ? `<div style="font-size:10px; color:#64748b; font-weight:400; text-align:left; margin-top:2px;">${escapeHtml(membersText)}</div>` : ''}
          </td>
        </tr>
      `;
    })
    .join('');

  const showEventWiseTable = reportType !== 'college_digest' && (!isSpecificEvent || computedStats.eventWise.length > 0);
  const showCollegeTable =
    reportType === 'college_digest' ||
    reportType === 'executive_summary' ||
    reportType === 'authority_digest' ||
    reportType === 'director_meeting_dossier' ||
    reportType === 'today_snapshot';

  const sbGlobal = computedStats.statusBreakdown || createEmptyStatusCounts();

  const bodyHtml = `
    <p style="font-size:15px; margin:0 0 8px; color:#223668; font-weight:700;">
      ${escapeHtml(salutation)}
    </p>
    <div style="margin:0 0 14px; padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #c88c32;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.4px; color:#223668; text-transform:uppercase;">
        ${BRAND_NAME} &bull; HIET GHAZIABAD ANNUAL FEST ${scheduleSlotLabel ? `&bull; ${escapeHtml(scheduleSlotLabel)}` : ''}
      </div>
      <div style="font-size:12px; font-weight:600; color:#444444; margin-top:2px;">
        ${THEME_TAGLINE}
      </div>
    </div>
    <p style="font-size:13.5px; line-height:1.65; color:#222222; margin:0 0 16px;">
      Here is the complete registration briefing for <strong style="color:#223668;">${BRAND_NAME}</strong> covering
      <strong style="color:#006064;">${escapeHtml(scopeLabel)}</strong> generated on
      <strong>${escapeHtml(istNowLabel)} IST</strong>.
    </p>

    ${remarks ? `
      <div style="margin:0 0 18px; padding:12px 14px; background:#f2e8d9; border-left:3px solid #c88c32; border-radius:6px;">
        <div style="font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:0.8px; color:#223668;">Executive / Coordinator Note</div>
        <p style="margin:5px 0 0; font-size:13px; color:#222222; line-height:1.6; white-space:pre-wrap;">${escapeHtml(remarks)}</p>
      </div>
    ` : ''}

    <!-- Primary KPI Strip -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; margin:0 0 12px;">
      <tr>
        <td class="kpi-col" width="25%" style="padding:0 4px 0 0; vertical-align:top;">
          <div style="background:#f5f6fa; border:1px solid #d9dee9; border-radius:6px; padding:10px 6px; text-align:center;">
            <div style="font-size:10px; color:#6e6e6e; font-weight:700; text-transform:uppercase;">Total Teams</div>
            <div style="font-size:22px; font-weight:800; color:#223668; margin-top:3px;">${computedStats.totalTeams}</div>
            <div style="font-size:10px; color:#475569; margin-top:2px;">${computedStats.soloTeams} Solo &bull; ${computedStats.groupTeams} Squad</div>
          </div>
        </td>
        <td class="kpi-col" width="25%" style="padding:0 4px; vertical-align:top;">
          <div style="background:#f5f6fa; border:1px solid #a6e3d8; border-radius:6px; padding:10px 6px; text-align:center;">
            <div style="font-size:10px; color:#006064; font-weight:700; text-transform:uppercase;">Total Students</div>
            <div style="font-size:22px; font-weight:800; color:#006064; margin-top:3px;">${computedStats.totalStudents}</div>
            <div style="font-size:10px; color:#475569; margin-top:2px;">${computedStats.uniqueStudentsCount} Unique Emails</div>
          </div>
        </td>
        <td class="kpi-col" width="25%" style="padding:0 4px; vertical-align:top;">
          <div style="background:#f2e8d9; border:1px solid #dec8a0; border-radius:6px; padding:10px 6px; text-align:center;">
            <div style="font-size:10px; color:#8c5a12; font-weight:700; text-transform:uppercase;">Total Colleges</div>
            <div style="font-size:22px; font-weight:800; color:#c88c32; margin-top:3px;">${computedStats.totalColleges}</div>
            <div style="font-size:10px; color:#6b4f1d; margin-top:2px;">${computedStats.hietCollegesCount} HIET &bull; ${computedStats.outsideCollegesCount} Outside</div>
          </div>
        </td>
        <td class="kpi-col" width="25%" style="padding:0 0 0 4px; vertical-align:top;">
          <div style="background:#f5f6fa; border:1px solid #d9dee9; border-radius:6px; padding:10px 6px; text-align:center;">
            <div style="font-size:10px; color:#176b9b; font-weight:700; text-transform:uppercase;">Today (IST)</div>
            <div style="font-size:22px; font-weight:800; color:#176b9b; margin-top:3px;">+${computedStats.todayTeams}</div>
            <div style="font-size:10px; color:#475569; margin-top:2px;">+${computedStats.todayStudents} Students &bull; ${computedStats.activeEventsCount}/${computedStats.totalCatalogEvents} Events</div>
          </div>
        </td>
      </tr>
    </table>

    <!-- Basic Breakdown Meeting Bar -->
    <div style="margin:0 0 20px; padding:10px 12px; background:#f8fafc; border:1px solid #d9dee9; border-radius:6px; font-size:11.5px; color:#1e293b; line-height:1.65;">
      <div>
        <strong style="color:#223668;">Campus Split:</strong>
        HIET Ghaziabad: <strong>${computedStats.hietTeams} Teams (${computedStats.hietStudents} Students)</strong>
        &nbsp;|&nbsp;
        Outside Colleges (${computedStats.outsideCollegesCount}): <strong>${computedStats.outsideTeams} Teams (${computedStats.outsideStudents} Students)</strong>
      </div>
      <div>
        <strong style="color:#223668;">Track Split:</strong>
        Technical: <strong>${computedStats.technicalTeams} Teams (${computedStats.technicalStudents} Students)</strong>
        &nbsp;|&nbsp;
        Cultural: <strong>${computedStats.culturalTeams} Teams (${computedStats.culturalStudents} Students)</strong>
      </div>
      <div>
        <strong style="color:#223668;">Verification Desk Status:</strong>
        Pending: <strong>${sbGlobal.pending}</strong> &bull;
        Verified: <strong>${sbGlobal.verified}</strong> &bull;
        Checked-In: <strong>${sbGlobal.checkedIn}</strong> &bull;
        Rejected: <strong>${sbGlobal.rejected}</strong>
      </div>
    </div>

    ${showEventWiseTable ? `
      <div style="margin:0 0 22px;">
        <h3 style="margin:0 0 8px; font-size:14px; color:#223668; border-bottom:2px solid #223668; padding-bottom:5px; text-transform:uppercase;">
          1. Event-Wise Registration Summary (${computedStats.activeEventsCount} Active Events)
        </h3>
        <div style="width:100%; overflow-x:auto;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border:1px solid #d9dee9; background:#ffffff;">
            <thead>
              <tr style="background:#223668; color:#ffffff; text-align:left;">
                <th style="padding:8px 9px; font-size:11px;">Event &amp; Track</th>
                <th style="padding:8px 6px; font-size:11px; text-align:center;">Teams</th>
                <th style="padding:8px 6px; font-size:11px; text-align:center;">Students</th>
                <th style="padding:8px 6px; font-size:11px; text-align:center;">Colleges</th>
                <th style="padding:8px 6px; font-size:11px; text-align:center;">HIET / Outside</th>
                <th style="padding:8px 6px; font-size:11px; text-align:center;">Today</th>
                <th style="padding:8px 6px; font-size:11px; text-align:center;">Share</th>
              </tr>
            </thead>
            <tbody>
              ${eventSummaryRowsHtml || '<tr><td colspan="7" style="padding:14px; text-align:center; color:#64748b; font-size:12.5px;">No registrations match this scope.</td></tr>'}
              ${computedStats.eventWise.length > 0 ? `
                <tr style="background:#eff6ff; font-weight:800;">
                  <td style="padding:9px; color:#223668; font-size:12px;">GRAND TOTAL (${computedStats.activeEventsCount} Active Events)</td>
                  <td style="padding:9px 6px; text-align:center; color:#223668; font-size:12.5px;">${computedStats.totalTeams}</td>
                  <td style="padding:9px 6px; text-align:center; color:#006064; font-size:12.5px;">${computedStats.totalStudents}</td>
                  <td style="padding:9px 6px; text-align:center; color:#c88c32; font-size:12.5px;">${computedStats.totalColleges}</td>
                  <td style="padding:9px 6px; text-align:center; color:#334155; font-size:11px;">H:${computedStats.hietTeams}T | E:${computedStats.outsideTeams}T</td>
                  <td style="padding:9px 6px; text-align:center; color:#047857; font-size:11.5px;">+${computedStats.todayTeams}T</td>
                  <td style="padding:9px 6px; text-align:center; color:#223668; font-size:11.5px;">100%</td>
                </tr>
              ` : ''}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    ${eventDeepDiveHtml}

    ${showCollegeTable ? `
      <div style="margin:0 0 22px;">
        <h3 style="margin:0 0 8px; font-size:14px; color:#223668; border-bottom:2px solid #223668; padding-bottom:5px; text-transform:uppercase;">
          2. College-Wise Participation &amp; Event Counts (${computedStats.totalColleges} Colleges${remainingColleges > 0 ? ` — Showing Top 60` : ''})
        </h3>
        <div style="width:100%; overflow-x:auto;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border:1px solid #d9dee9; background:#ffffff;">
            <thead>
              <tr style="background:#223668; color:#ffffff; text-align:left;">
                <th style="padding:8px 6px; font-size:11px; text-align:center;">#</th>
                <th style="padding:8px 9px; font-size:11px;">College / Institution</th>
                <th style="padding:8px 6px; font-size:11px; text-align:center;">Teams</th>
                <th style="padding:8px 6px; font-size:11px; text-align:center;">Students</th>
                <th style="padding:8px 9px; font-size:11px;">Events Joined (Teams &amp; Students)</th>
              </tr>
            </thead>
            <tbody>
              ${collegeRowsHtml || '<tr><td colspan="5" style="padding:14px; text-align:center; color:#64748b; font-size:12.5px;">No college data available.</td></tr>'}
            </tbody>
          </table>
        </div>
        ${remainingColleges > 0 ? `
          <p style="margin:6px 0 0; font-size:11.5px; color:#64748b; font-style:italic;">
            +${remainingColleges} more colleges included in the Executive Summary sheet of the attached Excel workbook.
          </p>
        ` : ''}
      </div>
    ` : ''}

    ${branchSummaryText || yearSummaryText ? `
      <div style="margin:0 0 20px; padding:11px 12px; background:#f8fafc; border:1px solid #d9dee9; border-radius:6px; font-size:11.5px; color:#334155; line-height:1.65;">
        ${branchSummaryText ? `<div style="margin-bottom:4px;"><strong style="color:#223668;">Top Branches:</strong> ${branchSummaryText}</div>` : ''}
        ${yearSummaryText ? `<div><strong style="color:#223668;">Year Distribution:</strong> ${yearSummaryText}</div>` : ''}
      </div>
    ` : ''}

    ${shouldRenderRoster ? `
      <div style="margin:0 0 18px;">
        <h3 style="margin:0 0 8px; font-size:14px; color:#223668; border-bottom:2px solid #223668; padding-bottom:5px; text-transform:uppercase;">
          3. Registered Teams &amp; Participant Roster (${escapeHtml(scopeLabel)})
        </h3>
        <div style="width:100%; overflow-x:auto;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border:1px solid #d9dee9; background:#ffffff;">
            <thead>
              <tr style="background:#223668; color:#ffffff; text-align:left;">
                <th style="padding:7px; font-size:11px;">Team ID</th>
                <th style="padding:7px; font-size:11px;">Team &amp; Event</th>
                <th style="padding:7px; font-size:11px;">Team Leader</th>
                <th style="padding:7px; font-size:11px;">Institution</th>
                <th style="padding:7px; font-size:11px; text-align:center;">Size &amp; Members</th>
              </tr>
            </thead>
            <tbody>
              ${rosterRowsHtml}
            </tbody>
          </table>
        </div>
        ${rosterTruncated > 0 ? `
          <p style="margin:8px 0 0; font-size:11.5px; color:#6e6e6e; font-style:italic;">
            Showing latest ${rosterSlice.length} of ${teams.length} teams in email body. See the attached Excel workbook for all ${teams.length} teams.
          </p>
        ` : ''}
      </div>
    ` : ''}

    ${attachExcel && teams.length > 0 ? `
      <div style="margin:0; padding:12px 14px; background:#e6f6f3; border:1px solid #a6e3d8; border-radius:6px; font-size:12.5px; color:#006064; line-height:1.55;">
        <strong>Attached Multi-Sheet Excel Workbook (.xlsx):</strong>
        Includes <strong>Executive Summary</strong> (All Events + All Colleges + Branch/Year counts),
        <strong>Event-Wise Detailed</strong> (College breakdown per Event),
        <strong>Overall Registrations</strong> (Full team &amp; member details), and individual tabs for all ${activeEvents.length} active events.
      </div>
    ` : ''}
  `;

  return buildResponsiveEmailDocument({
    badgeText,
    title: `${BRAND_NAME} — ${badgeText}`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

module.exports = {
  isHietCollege,
  getTeamStudentCount,
  computeDetailedMeetingStats,
  buildDetailedReportEmailHtml
};
