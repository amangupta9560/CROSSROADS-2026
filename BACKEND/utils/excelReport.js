const ExcelJS = require('exceljs');
const { BRAND_NAME, IDENTITY, getEventDisplay } = require('./mailer');
const { computeDetailedMeetingStats } = require('./registrationReportService');

const sanitizeSpreadsheetCell = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val);
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
};

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
};

const TEAM_END_BORDER = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'medium', color: { argb: 'FF64748B' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
};

const formatRegStatusLabel = (status) => {
  const s = (status || 'pending').toLowerCase();
  if (s === 'verified') return 'Verified';
  if (s === 'checked-in') return 'Checked In';
  if (s === 'rejected') return 'Rejected';
  return 'Pending';
};

/**
 * Compute dynamic auto-fit column widths across all unmerged header/data rows
 * so long college names, team names, and email addresses never clip.
 */
const autoFitColumns = (sheet, { skipRowNumbers = [], minWidths = [], maxWidth = 48 } = {}) => {
  const skipSet = new Set(skipRowNumbers);
  sheet.columns.forEach((col, colIndex) => {
    const minW = minWidths[colIndex] || 10;
    let maxLen = minW;

    col.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
      if (skipSet.has(rowNumber)) return;
      if (cell.isMerged && cell.master && cell.master.col !== cell.col) return;
      if (cell.isMerged) {
        const rawMerge = sheet._merges?.[cell.master?.address];
        const mergeRange = rawMerge?.model || rawMerge;
        if (mergeRange && mergeRange.left !== mergeRange.right) return;
      }

      const raw = cell.value === null || cell.value === undefined ? '' : String(cell.value);
      const longestLine = raw
        .split('\n')
        .reduce((acc, line) => Math.max(acc, line.length), 0);
      if (longestLine + 3 > maxLen) {
        maxLen = longestLine + 3;
      }
    });

    col.width = Math.min(Math.max(maxLen, minW), maxWidth);
  });
};

const getUniqueSheetTitle = (baseTitle, usedSet) => {
  const cleaned = String(baseTitle || 'Sheet')
    .replace(/[\/\\?*:[\]]/g, '')
    .trim() || 'Sheet';
  let candidate = cleaned.substring(0, 31);
  let suffix = 2;
  while (usedSet.has(candidate.toLowerCase())) {
    const tag = ` (${suffix++})`;
    candidate = `${cleaned.substring(0, Math.max(1, 31 - tag.length))}${tag}`;
  }
  usedSet.add(candidate.toLowerCase());
  return candidate;
};

/**
 * Populate a detailed team + member worksheet with Group Column Spans, vertical Team Row Spans,
 * Navy/Gold styling, and an optional Participating Colleges summary table below the roster.
 */
const populateDetailedTeamSheet = (sheet, teamList, sheetTitle, { collegeSummary = null } = {}) => {
  const totalStudents = teamList.reduce((acc, t) => acc + (t.teamSize || 1), 0);
  const uniqueColleges = new Set(
    teamList.map((t) => (t.college || '').trim().toLowerCase()).filter(Boolean)
  ).size;

  // Row 1: Top Navy Banner (colSpan A1:Q1)
  sheet.addRow([`${BRAND_NAME} — ${sheetTitle}`]);
  sheet.mergeCells('A1:Q1');
  const titleCell = sheet.getCell('A1');
  titleCell.font = { bold: true, size: 15, color: { argb: 'FFFACC15' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 34;

  // Row 2: Subtitle Metadata (colSpan A2:Q2)
  sheet.addRow([
    `${IDENTITY.institute}  |  Fest: ${IDENTITY.festDates}  |  Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`
  ]);
  sheet.mergeCells('A2:Q2');
  const subCell = sheet.getCell('A2');
  subCell.font = { italic: true, size: 10, color: { argb: 'FF334155' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 22;

  // Row 3: KPI Summary Cards Strip using Column Spans
  const kpiRow = sheet.addRow(new Array(17).fill(''));
  kpiRow.height = 24;
  const kpiBlocks = [
    { range: 'A3:D3', text: `TOTAL TEAMS: ${teamList.length}`, bg: 'FFE0F2FE', fg: 'FF0369A1' },
    { range: 'E3:H3', text: `TOTAL STUDENTS: ${totalStudents}`, bg: 'FFDCFCE7', fg: 'FF15803D' },
    { range: 'I3:M3', text: `PARTICIPATING COLLEGES: ${uniqueColleges}`, bg: 'FFEDE9FE', fg: 'FF6D28D9' },
    { range: 'N3:Q3', text: `PORTAL: ${IDENTITY.websiteUrl}`, bg: 'FFFEF3C7', fg: 'FFB45309' }
  ];
  kpiBlocks.forEach((b) => {
    sheet.mergeCells(b.range);
    const startCol = b.range.split(':')[0];
    const cell = sheet.getCell(startCol);
    cell.value = b.text;
    cell.font = { bold: true, size: 10, color: { argb: b.fg } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: b.bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = THIN_BORDER;
  });

  // Row 4: Super-Header Group Labels (colSpan across logical sections)
  const groupRow = sheet.addRow(new Array(17).fill(''));
  groupRow.height = 24;
  const superGroups = [
    { range: 'A4:E4', label: 'TEAM & EVENT DETAILS', bg: 'FF223668' },
    { range: 'F4:I4', label: 'INSTITUTION & ACADEMICS', bg: 'FF0F766E' },
    { range: 'J4:N4', label: 'PARTICIPANT ROSTER (LEADER + TEAMMATES)', bg: 'FF4338CA' },
    { range: 'O4:Q4', label: 'VERIFICATION & TRACKING', bg: 'FF0F172A' }
  ];
  superGroups.forEach((g) => {
    sheet.mergeCells(g.range);
    const cell = sheet.getCell(g.range.split(':')[0]);
    cell.value = g.label;
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: g.bg } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = THIN_BORDER;
  });

  // Row 5: Navy Background + Bold Gold Sub-Headers
  const headers = [
    'S.NO',
    'TEAM ID',
    'TEAM NAME',
    'EVENT NAME',
    'SIZE',
    'COLLEGE / INSTITUTION',
    'BRANCH',
    'YEAR',
    'REGISTERED DATE',
    'ROLE',
    'PARTICIPANT NAME',
    'PARTICIPANT EMAIL',
    'CALLING MOBILE',
    'WHATSAPP NO.',
    'EXTRA MEMBERS',
    'STATUS',
    'EXPORTED'
  ];
  const headerRow = sheet.addRow(headers);
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FFFACC15' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = THIN_BORDER;
  });

  const skipRows = [1, 2, 3, 4];

  if (teamList.length === 0) {
    const emptyRow = sheet.addRow(['No registrations recorded in this scope yet.']);
    sheet.mergeCells(`A${emptyRow.number}:Q${emptyRow.number}`);
    emptyRow.height = 24;
    emptyRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    emptyRow.getCell(1).font = { italic: true, size: 10, color: { argb: 'FF64748B' } };
    skipRows.push(emptyRow.number);
  } else {
    teamList.forEach((team, teamIdx) => {
      const members = Array.isArray(team.members) ? team.members : [];
      const participants = [
        {
          role: 'Leader (TO)',
          name: team.leader?.name || '',
          email: team.leader?.email || '',
          mobile: team.leader?.mobile || '',
          whatsapp: team.leader?.whatsapp || team.leader?.mobile || ''
        },
        ...members.map((m, mIdx) => ({
          role: `Member ${mIdx + 2} (CC)`,
          name: m.name || '',
          email: m.email || '',
          mobile: m.mobile || '—',
          whatsapp: m.mobile || '—'
        }))
      ];

      const startRowIdx = sheet.rowCount + 1;
      const endRowIdx = startRowIdx + participants.length - 1;
      const isAltBand = teamIdx % 2 === 1;
      const bandFill = isAltBand
        ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
        : { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };

      const regDateStr = team.appliedAt
        ? new Date(team.appliedAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })
        : '';

      const statusLabel = formatRegStatusLabel(team.status);

      participants.forEach((p, pIdx) => {
        const isFirst = pIdx === 0;
        const isLast = pIdx === participants.length - 1;

        const row = sheet.addRow([
          isFirst ? teamIdx + 1 : '',
          isFirst ? sanitizeSpreadsheetCell(team.teamId) : '',
          isFirst ? sanitizeSpreadsheetCell(team.teamName) : '',
          isFirst ? sanitizeSpreadsheetCell(getEventDisplay(team.event)) : '',
          isFirst ? (team.teamSize || participants.length) : '',
          isFirst ? sanitizeSpreadsheetCell(team.college) : '',
          isFirst ? sanitizeSpreadsheetCell(team.branch) : '',
          isFirst ? sanitizeSpreadsheetCell(team.year) : '',
          isFirst ? regDateStr : '',
          p.role,
          sanitizeSpreadsheetCell(p.name),
          sanitizeSpreadsheetCell(p.email),
          sanitizeSpreadsheetCell(p.mobile),
          sanitizeSpreadsheetCell(p.whatsapp),
          isFirst ? members.length : '',
          isFirst ? statusLabel : '',
          isFirst ? (team.exported ? 'Yes' : 'No') : ''
        ]);

        row.height = 20;
        row.eachCell((cell, colNumber) => {
          cell.fill = bandFill;
          cell.border = isLast ? TEAM_END_BORDER : THIN_BORDER;
          cell.alignment = {
            vertical: 'middle',
            horizontal: [1, 5, 8, 9, 10, 15, 16, 17].includes(colNumber) ? 'center' : 'left',
            wrapText: true
          };
          if (colNumber === 10) {
            cell.font = {
              bold: isFirst,
              size: 10,
              color: { argb: isFirst ? 'FF0369A1' : 'FF475569' }
            };
          } else if (colNumber === 2 && isFirst) {
            cell.font = { bold: true, size: 10, color: { argb: 'FF1E3A8A' } };
          } else if (colNumber === 16 && isFirst) {
            const statusColor =
              statusLabel === 'Checked In'
                ? 'FF047857'
                : statusLabel === 'Verified'
                  ? 'FF1D4ED8'
                  : statusLabel === 'Rejected'
                    ? 'FFB91C1C'
                    : 'FFB45309';
            cell.font = { bold: true, size: 10, color: { argb: statusColor } };
          } else {
            cell.font = { size: 10, color: { argb: 'FF0F172A' } };
          }
        });
      });

      if (participants.length > 1) {
        const teamColsToSpan = [1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 16, 17];
        teamColsToSpan.forEach((colIdx) => {
          sheet.mergeCells(startRowIdx, colIdx, endRowIdx, colIdx);
        });
      }
    });
  }

  // Optional Participating Colleges Summary Block below event roster for instant meeting answers
  if (Array.isArray(collegeSummary) && collegeSummary.length > 0) {
    sheet.addRow([]);
    const secRow = sheet.addRow([`COLLEGE-WISE SUMMARY FOR ${sheetTitle.toUpperCase()}`]);
    sheet.mergeCells(`A${secRow.number}:I${secRow.number}`);
    secRow.height = 24;
    secRow.getCell(1).font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
    secRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    secRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
    skipRows.push(secRow.number);

    const colHead = sheet.addRow([
      'S.NO',
      'COLLEGE / INSTITUTION',
      'CATEGORY',
      'TEAMS',
      'SOLO / GROUP',
      'STUDENTS',
      'BRANCHES REPRESENTED',
      '',
      ''
    ]);
    sheet.mergeCells(`G${colHead.number}:I${colHead.number}`);
    colHead.height = 23;
    colHead.eachCell((c) => {
      c.font = { bold: true, size: 10, color: { argb: 'FFFACC15' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = THIN_BORDER;
    });

    collegeSummary.forEach((c, idx) => {
      const r = sheet.addRow([
        idx + 1,
        sanitizeSpreadsheetCell(c.college),
        c.isHiet ? 'HIET' : 'Outside',
        c.teamsCount,
        `${c.soloCount} Solo / ${c.groupCount} Group`,
        c.studentsCount,
        sanitizeSpreadsheetCell((c.branches || []).join(', ')),
        '',
        ''
      ]);
      sheet.mergeCells(`G${r.number}:I${r.number}`);
      r.height = 20;
      r.eachCell((cell, colNo) => {
        cell.border = THIN_BORDER;
        cell.alignment = { horizontal: [2, 7, 8, 9].includes(colNo) ? 'left' : 'center', vertical: 'middle', wrapText: true };
        if (idx % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      });
    });
  }

  sheet.views = [{ state: 'frozen', ySplit: 5 }];
  autoFitColumns(sheet, {
    skipRowNumbers: skipRows,
    minWidths: [7, 19, 20, 24, 7, 28, 16, 11, 15, 15, 22, 26, 15, 15, 13, 13, 10],
    maxWidth: 46
  });
};

/**
 * Populate Executive Summary sheet with Overall Meeting KPIs, Complete 16-Event Table,
 * Full College-Wise Breakdown, and Academic Branch/Year Summary.
 */
const populateSummarySheet = (sheet, stats, scopeLabel) => {
  const skipRows = [];
  const sb = stats.statusBreakdown || {};

  // Banner (A1:L1)
  sheet.addRow([`${BRAND_NAME} — EXECUTIVE MEETING SUMMARY (${scopeLabel})`]);
  sheet.mergeCells('A1:L1');
  skipRows.push(1);
  const titleCell = sheet.getCell('A1');
  titleCell.font = { bold: true, size: 14, color: { argb: 'FFFACC15' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 32;

  sheet.addRow([
    `Teams: ${stats.totalTeams} (${stats.soloTeams} Solo / ${stats.groupTeams} Group)  |  Students: ${stats.totalStudents} (${stats.uniqueStudentsCount} Unique)  |  Colleges: ${stats.totalColleges} (HIET: ${stats.hietCollegesCount}, Outside: ${stats.outsideCollegesCount})  |  Active Events: ${stats.activeEventsCount}/${stats.totalCatalogEvents}  |  Today IST: +${stats.todayTeams}T (+${stats.todayStudents}S)`
  ]);
  sheet.mergeCells('A2:L2');
  skipRows.push(2);
  const subCell = sheet.getCell('A2');
  subCell.font = { bold: true, size: 10, color: { argb: 'FF0369A1' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  sheet.getRow(2).height = 28;

  sheet.addRow([
    `HIET Ghaziabad: ${stats.hietTeams} Teams (${stats.hietStudents} Students)  |  Outside Colleges: ${stats.outsideTeams} Teams (${stats.outsideStudents} Students)  |  Technical Track: ${stats.technicalTeams}T (${stats.technicalStudents}S)  |  Cultural Track: ${stats.culturalTeams}T (${stats.culturalStudents}S)  |  Status — Verified: ${sb.verified || 0}, Checked-In: ${sb.checkedIn || 0}, Pending: ${sb.pending || 0}, Rejected: ${sb.rejected || 0}`
  ]);
  sheet.mergeCells('A3:L3');
  skipRows.push(3);
  const splitCell = sheet.getCell('A3');
  splitCell.font = { bold: true, size: 9.5, color: { argb: 'FF1E293B' } };
  splitCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  splitCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  sheet.getRow(3).height = 24;

  sheet.addRow([]);

  // Section 1: Event-Wise Complete Breakdown
  const evSectionRow = sheet.addRow(['1. EVENT-WISE COMPLETE REGISTRATION BREAKDOWN (MEETING REFERENCE)']);
  sheet.mergeCells(`A${evSectionRow.number}:L${evSectionRow.number}`);
  skipRows.push(evSectionRow.number);
  evSectionRow.getCell(1).font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
  evSectionRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
  evSectionRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
  evSectionRow.height = 24;

  const evHeader = sheet.addRow([
    'S.NO',
    'EVENT NAME',
    'TRACK',
    'TOTAL TEAMS',
    'SOLO / GROUP',
    'TOTAL STUDENTS',
    'COLLEGES',
    'HIET (TEAMS / STU)',
    'OUTSIDE (TEAMS / STU)',
    'TODAY IST (T / S)',
    'VERIFIED / CHECKED-IN / PENDING',
    'SHARE (%)'
  ]);
  evHeader.height = 26;
  evHeader.eachCell((c) => {
    c.font = { bold: true, size: 9.5, color: { argb: 'FFFACC15' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.border = THIN_BORDER;
  });

  (stats.eventWise || []).forEach((ev, idx) => {
    const pct = stats.totalTeams > 0 ? `${Math.round((ev.teamsCount / stats.totalTeams) * 100)}%` : '0%';
    const evSb = ev.statusBreakdown || {};
    const row = sheet.addRow([
      idx + 1,
      sanitizeSpreadsheetCell(ev.eventName),
      ev.track,
      ev.teamsCount,
      `${ev.soloCount} Solo / ${ev.groupCount} Group`,
      ev.studentsCount,
      ev.collegesCount,
      `${ev.hietTeams}T (${ev.hietStudents}S)`,
      `${ev.outsideTeams}T (${ev.outsideStudents}S)`,
      `${ev.todayTeams}T (${ev.todayStudents}S)`,
      `V:${evSb.verified || 0} / C:${evSb.checkedIn || 0} / P:${evSb.pending || 0}`,
      pct
    ]);
    row.height = 20;
    row.eachCell((c, colNo) => {
      c.border = THIN_BORDER;
      c.alignment = { horizontal: colNo === 2 ? 'left' : 'center', vertical: 'middle' };
      if (ev.teamsCount === 0) {
        c.font = { size: 9.5, color: { argb: 'FF94A3B8' } };
      } else if (idx % 2 === 1) {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
    });
  });

  const evTotalRow = sheet.addRow([
    '',
    `GRAND TOTAL (${stats.activeEventsCount} Active Events)`,
    'All',
    stats.totalTeams,
    `${stats.soloTeams} Solo / ${stats.groupTeams} Group`,
    stats.totalStudents,
    stats.totalColleges,
    `${stats.hietTeams}T (${stats.hietStudents}S)`,
    `${stats.outsideTeams}T (${stats.outsideStudents}S)`,
    `${stats.todayTeams}T (${stats.todayStudents}S)`,
    `V:${sb.verified || 0} / C:${sb.checkedIn || 0} / P:${sb.pending || 0}`,
    '100%'
  ]);
  evTotalRow.height = 23;
  evTotalRow.eachCell((c, colNo) => {
    c.font = { bold: true, size: 10, color: { argb: 'FF0F172A' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
    c.border = TEAM_END_BORDER;
    c.alignment = { horizontal: colNo === 2 ? 'left' : 'center', vertical: 'middle' };
  });

  sheet.addRow([]);
  sheet.addRow([]);

  // Section 2: College-Wise Full Participation
  const colSectionRow = sheet.addRow(['2. COLLEGE-WISE PARTICIPATION & PER-EVENT STUDENT COUNTS']);
  sheet.mergeCells(`A${colSectionRow.number}:L${colSectionRow.number}`);
  skipRows.push(colSectionRow.number);
  colSectionRow.getCell(1).font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
  colSectionRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
  colSectionRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
  colSectionRow.height = 24;

  const colHeaderRow = sheet.addRow([
    'S.NO',
    'COLLEGE / INSTITUTION',
    'CATEGORY',
    'TOTAL TEAMS',
    'SOLO / GROUP',
    'TOTAL STUDENTS',
    'EVENTS JOINED',
    'EVENT-WISE TEAMS & STUDENTS',
    '',
    '',
    '',
    ''
  ]);
  sheet.mergeCells(`H${colHeaderRow.number}:L${colHeaderRow.number}`);
  colHeaderRow.height = 24;
  colHeaderRow.eachCell((c) => {
    c.font = { bold: true, size: 9.5, color: { argb: 'FFFACC15' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = THIN_BORDER;
  });

  (stats.allColleges || []).forEach((col, idx) => {
    const evDetailText = (col.eventDetails || [])
      .map((d) => `${d.eventName}: ${d.teamsCount}T (${d.studentsCount}S)`)
      .join(', ');
    const r = sheet.addRow([
      idx + 1,
      sanitizeSpreadsheetCell(col.college),
      col.isHiet ? 'HIET' : 'Outside',
      col.teamsCount,
      `${col.soloCount} Solo / ${col.groupCount} Group`,
      col.studentsCount,
      col.eventsCount,
      sanitizeSpreadsheetCell(evDetailText),
      '',
      '',
      '',
      ''
    ]);
    sheet.mergeCells(`H${r.number}:L${r.number}`);
    r.height = 22;
    r.eachCell((c, colNo) => {
      c.border = THIN_BORDER;
      c.alignment = {
        horizontal: colNo === 2 || colNo >= 8 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true
      };
      if (idx % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    });
  });

  sheet.addRow([]);
  sheet.addRow([]);

  // Section 3: Branch & Year Academic Distribution
  const acadSectionRow = sheet.addRow(['3. BRANCH-WISE & ACADEMIC YEAR BREAKDOWN']);
  sheet.mergeCells(`A${acadSectionRow.number}:G${acadSectionRow.number}`);
  skipRows.push(acadSectionRow.number);
  acadSectionRow.getCell(1).font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
  acadSectionRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4338CA' } };
  acadSectionRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
  acadSectionRow.height = 24;

  const acadHeaderRow = sheet.addRow([
    'DIMENSION',
    'BRANCH / YEAR',
    'TOTAL TEAMS',
    'TOTAL STUDENTS',
    'SHARE OF STUDENTS (%)',
    '',
    ''
  ]);
  sheet.mergeCells(`E${acadHeaderRow.number}:G${acadHeaderRow.number}`);
  acadHeaderRow.height = 22;
  acadHeaderRow.eachCell((c) => {
    c.font = { bold: true, size: 9.5, color: { argb: 'FFFACC15' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = THIN_BORDER;
  });

  const acadRows = [
    ...(stats.branchWise || []).map((b) => ({ dim: 'Branch', label: b.branch, t: b.teamsCount, s: b.studentsCount })),
    ...(stats.yearWise || []).map((y) => ({ dim: 'Academic Year', label: y.year, t: y.teamsCount, s: y.studentsCount }))
  ];
  acadRows.forEach((item, idx) => {
    const share = stats.totalStudents > 0 ? `${Math.round((item.s / stats.totalStudents) * 100)}%` : '0%';
    const r = sheet.addRow([item.dim, sanitizeSpreadsheetCell(item.label), item.t, item.s, share, '', '']);
    sheet.mergeCells(`E${r.number}:G${r.number}`);
    r.height = 19;
    r.eachCell((c, colNo) => {
      c.border = THIN_BORDER;
      c.alignment = { horizontal: colNo === 2 ? 'left' : 'center', vertical: 'middle' };
      if (idx % 2 === 1) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    });
  });

  autoFitColumns(sheet, {
    skipRowNumbers: skipRows,
    minWidths: [8, 30, 14, 14, 18, 16, 12, 18, 20, 18, 24, 12],
    maxWidth: 48
  });
};

/**
 * Populate dedicated Event-Wise College Matrix sheet so Director Sir can inspect every participating
 * college, team count, student count, and branch split grouped inside each event.
 */
const populateEventCollegeMatrixSheet = (sheet, stats, scopeLabel) => {
  const skipRows = [1, 2];

  sheet.addRow([`${BRAND_NAME} — EVENT-WISE DETAILED COLLEGE MATRIX (${scopeLabel})`]);
  sheet.mergeCells('A1:I1');
  const titleCell = sheet.getCell('A1');
  titleCell.font = { bold: true, size: 14, color: { argb: 'FFFACC15' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 32;

  sheet.addRow([
    `Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST  |  Active Events: ${stats.activeEventsCount}/${stats.totalCatalogEvents}  |  Total Teams: ${stats.totalTeams}  |  Total Students: ${stats.totalStudents}`
  ]);
  sheet.mergeCells('A2:I2');
  const subCell = sheet.getCell('A2');
  subCell.font = { bold: true, size: 10, color: { argb: 'FF0369A1' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 24;

  const activeEvents = (stats.eventWise || []).filter((ev) => ev.teamsCount > 0);
  const zeroEvents = (stats.eventWise || []).filter((ev) => ev.teamsCount === 0);

  activeEvents.forEach((ev) => {
    sheet.addRow([]);
    const bannerRow = sheet.addRow([
      `${ev.eventName.toUpperCase()} (${ev.track})  —  Teams: ${ev.teamsCount} (${ev.soloCount} Solo / ${ev.groupCount} Group)  |  Students: ${ev.studentsCount}  |  Colleges: ${ev.collegesCount}  |  HIET: ${ev.hietTeams}T (${ev.hietStudents}S)  |  Outside: ${ev.outsideTeams}T (${ev.outsideStudents}S)`
    ]);
    sheet.mergeCells(`A${bannerRow.number}:I${bannerRow.number}`);
    skipRows.push(bannerRow.number);
    bannerRow.height = 24;
    bannerRow.getCell(1).font = { bold: true, size: 10.5, color: { argb: 'FFFFFFFF' } };
    bannerRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF223668' } };
    bannerRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };

    const hdr = sheet.addRow([
      'S.NO',
      'PARTICIPATING COLLEGE / INSTITUTION',
      'CATEGORY',
      'TEAMS',
      'SOLO',
      'GROUP',
      'STUDENTS',
      'BRANCHES',
      'TEAM IDs'
    ]);
    hdr.height = 22;
    hdr.eachCell((c) => {
      c.font = { bold: true, size: 9.5, color: { argb: 'FFFACC15' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = THIN_BORDER;
    });

    (ev.collegeBreakdown || []).forEach((c, idx) => {
      const r = sheet.addRow([
        idx + 1,
        sanitizeSpreadsheetCell(c.college),
        c.isHiet ? 'HIET' : 'Outside',
        c.teamsCount,
        c.soloCount,
        c.groupCount,
        c.studentsCount,
        sanitizeSpreadsheetCell((c.branches || []).join(', ')),
        sanitizeSpreadsheetCell((c.teamIds || []).join(', '))
      ]);
      r.height = 20;
      r.eachCell((cell, colNo) => {
        cell.border = THIN_BORDER;
        cell.alignment = {
          horizontal: [2, 8, 9].includes(colNo) ? 'left' : 'center',
          vertical: 'middle',
          wrapText: true
        };
        if (idx % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      });
    });

    const subRow = sheet.addRow([
      '',
      `TOTAL FOR ${ev.eventName.toUpperCase()}`,
      `${ev.collegesCount} Colleges`,
      ev.teamsCount,
      ev.soloCount,
      ev.groupCount,
      ev.studentsCount,
      '—',
      '—'
    ]);
    subRow.height = 21;
    subRow.eachCell((c, colNo) => {
      c.font = { bold: true, size: 9.5, color: { argb: 'FF0F172A' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
      c.border = TEAM_END_BORDER;
      c.alignment = { horizontal: colNo === 2 ? 'left' : 'center', vertical: 'middle' };
    });
  });

  if (zeroEvents.length > 0) {
    sheet.addRow([]);
    const zRow = sheet.addRow([
      `EVENTS CURRENTLY AT 0 REGISTRATIONS (${zeroEvents.length}): ${zeroEvents.map((z) => z.eventName).join(', ')}`
    ]);
    sheet.mergeCells(`A${zRow.number}:I${zRow.number}`);
    skipRows.push(zRow.number);
    zRow.height = 24;
    zRow.getCell(1).font = { bold: true, size: 10, color: { argb: 'FF64748B' } };
    zRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    zRow.getCell(1).alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
  }

  autoFitColumns(sheet, {
    skipRowNumbers: skipRows,
    minWidths: [8, 34, 12, 10, 10, 10, 12, 24, 28],
    maxWidth: 48
  });
};

/**
 * Populate dedicated worksheet listing Project Exhibition submissions (Title, Domain, Description, GitHub, Live, PPT/Demo).
 */
const populateProjectExhibitionSheet = (sheet, projectTeams = []) => {
  sheet.addRow([`${BRAND_NAME} — PROJECT EXHIBITION SUBMISSIONS`]);
  sheet.mergeCells('A1:K1');
  const tCell = sheet.getCell('A1');
  tCell.font = { bold: true, size: 14, color: { argb: 'FFFACC15' } };
  tCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  tCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 30;

  sheet.addRow([
    `Total Project Teams: ${projectTeams.length}  |  Submitted: ${projectTeams.filter((t) => t.projectDetails?.title).length}  |  Pending: ${projectTeams.filter((t) => !t.projectDetails?.title).length}`
  ]);
  sheet.mergeCells('A2:K2');
  const sCell = sheet.getCell('A2');
  sCell.font = { bold: true, size: 10, color: { argb: 'FF0369A1' } };
  sCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
  sCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 22;

  const hdr = sheet.addRow([
    'S.NO',
    'TEAM ID',
    'TEAM NAME',
    'LEADER',
    'COLLEGE',
    'PROJECT TITLE',
    'DOMAIN',
    'DESCRIPTION',
    'GITHUB LINK',
    'LIVE URL',
    'PPT / DEMO VIDEO'
  ]);
  hdr.height = 24;
  hdr.eachCell((c) => {
    c.font = { bold: true, size: 10, color: { argb: 'FFFACC15' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.border = THIN_BORDER;
  });

  projectTeams.forEach((team, idx) => {
    const p = team.projectDetails || {};
    const row = sheet.addRow([
      idx + 1,
      sanitizeSpreadsheetCell(team.teamId),
      sanitizeSpreadsheetCell(team.teamName),
      sanitizeSpreadsheetCell(team.leader?.name || ''),
      sanitizeSpreadsheetCell(team.college || ''),
      sanitizeSpreadsheetCell(p.title || 'Pending Submission'),
      sanitizeSpreadsheetCell(p.domain || '—'),
      sanitizeSpreadsheetCell(p.description || '—'),
      sanitizeSpreadsheetCell(p.githubUrl || '—'),
      sanitizeSpreadsheetCell(p.liveUrl || '—'),
      sanitizeSpreadsheetCell(p.pptOrDemoUrl || '—')
    ]);
    row.height = 22;
    row.eachCell((cell, colNo) => {
      cell.border = THIN_BORDER;
      cell.alignment = {
        horizontal: colNo === 1 ? 'center' : 'left',
        vertical: 'middle',
        wrapText: true
      };
      if (idx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }
      cell.font = { size: 10, color: { argb: 'FF0F172A' } };
    });
  });

  autoFitColumns(sheet, {
    skipRowNumbers: [1, 2],
    minWidths: [8, 18, 20, 18, 26, 26, 20, 36, 32, 28, 28],
    maxWidth: 52
  });
};

/**
 * Build full multi-sheet ExcelJS workbook cleanly in memory with Executive Summary,
 * Event-Wise Detailed College Matrix, Overall All Registrations, and per-Event detailed worksheets.
 */
const buildFormattedRegistrationWorkbook = async (teams = [], scopeLabel = 'All Registrations') => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `${BRAND_NAME} Admin (${IDENTITY.club})`;
  workbook.created = new Date();

  const usedSheetNames = new Set();
  const stats = computeDetailedMeetingStats(teams, { includeAllCatalogEvents: true });

  const summarySheet = workbook.addWorksheet(getUniqueSheetTitle('Executive Summary', usedSheetNames));
  populateSummarySheet(summarySheet, stats, scopeLabel);

  const matrixSheet = workbook.addWorksheet(getUniqueSheetTitle('Event-Wise Detailed', usedSheetNames));
  populateEventCollegeMatrixSheet(matrixSheet, stats, scopeLabel);

  const overallSheet = workbook.addWorksheet(getUniqueSheetTitle('Overall Registrations', usedSheetNames));
  populateDetailedTeamSheet(overallSheet, teams, `Overall Registrations (${scopeLabel})`);

  const eventStatsMap = new Map(stats.eventWise.map((ev) => [ev.event, ev]));
  const uniqueEvents = [...new Set(teams.map((t) => t.event).filter(Boolean))];
  uniqueEvents.forEach((evKey) => {
    const evTeams = teams.filter((t) => t.event === evKey);
    const evTitle = getUniqueSheetTitle(getEventDisplay(evKey), usedSheetNames);
    const evSheet = workbook.addWorksheet(evTitle);
    populateDetailedTeamSheet(evSheet, evTeams, getEventDisplay(evKey), {
      collegeSummary: eventStatsMap.get(evKey)?.collegeBreakdown || []
    });
  });

  const projectExhibitionTeams = teams.filter((t) => t.event === 'project-exhibition');
  if (projectExhibitionTeams.length > 0) {
    const projSheet = workbook.addWorksheet(
      getUniqueSheetTitle('Project Exhibition Projects', usedSheetNames)
    );
    populateProjectExhibitionSheet(projSheet, projectExhibitionTeams);
  }

  return workbook;
};

module.exports = {
  sanitizeSpreadsheetCell,
  buildFormattedRegistrationWorkbook
};
