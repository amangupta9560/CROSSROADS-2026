const ExcelJS = require('exceljs');
const { BRAND_NAME, IDENTITY, EVENT_SIZE_LIMITS, getEventDisplay } = require('./mailer');
const { EVENT_CATALOG } = require('./eventCatalog');
const { sanitizeSpreadsheetCell } = require('./excelReport');

const THIN_BORDER = {
  top: { style: 'thin', color: { argb: 'FF94A3B8' } },
  left: { style: 'thin', color: { argb: 'FF94A3B8' } },
  bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
  right: { style: 'thin', color: { argb: 'FF94A3B8' } }
};

const TEAM_BOTTOM_BORDER = {
  top: { style: 'thin', color: { argb: 'FF94A3B8' } },
  left: { style: 'thin', color: { argb: 'FF94A3B8' } },
  bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
  right: { style: 'thin', color: { argb: 'FF94A3B8' } }
};

const isSoloAttendanceEvent = (eventId) => {
  const catalogMeta = EVENT_CATALOG[eventId];
  if (catalogMeta && typeof catalogMeta.maxSize === 'number') return catalogMeta.maxSize === 1;
  const limits = EVENT_SIZE_LIMITS[eventId];
  return Array.isArray(limits) && limits[1] === 1;
};

const formatIstTimestamp = (dateInput = new Date()) => {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`;
};

const getParticipantRowsForTeam = (team) => {
  if (Array.isArray(team?.confirmedParticipants) && team.confirmedParticipants.length > 0) {
    return team.confirmedParticipants;
  }
  const solo = isSoloAttendanceEvent(team?.event);
  const rows = [
    {
      name: team?.leader?.name || 'Participant',
      role: solo ? 'Solo Participant' : 'Leader',
      college: team?.college || '-',
      mobile: team?.leader?.mobile || team?.leader?.whatsapp || '-'
    }
  ];
  if (!solo && Array.isArray(team?.members)) {
    team.members.forEach((m) => {
      if (!m?.name) return;
      rows.push({
        name: m.name,
        role: 'Member',
        college: m.college || team?.college || '-',
        mobile: m.mobile || '-'
      });
    });
  }
  return rows;
};

/**
 * Build print-ready Excel Attendance Sheet matching PDF dataset & ordering for Option A & Option B.
 * Keeps Present & Signature columns strictly blank for manual event-day verification.
 */
const buildAttendanceWorkbook = async ({
  teams = [],
  eventId,
  datasetMode = 'complete',
  snapshotVersion = null,
  generatedAt = new Date(),
  filterSummary = ''
}) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `${BRAND_NAME} Attendance Suite`;
  workbook.created = new Date();

  const eventDisplay = getEventDisplay(eventId);
  const eventMeta = EVENT_CATALOG[eventId] || {};
  const isSolo = isSoloAttendanceEvent(eventId);
  const sheetTitle = `${datasetMode === 'rsvp_confirmed' ? 'RSVP Confirmed' : 'Complete Reg'} Attendance`.slice(0, 31);

  const sheet = workbook.addWorksheet(sheetTitle, {
    views: [{ state: 'frozen', ySplit: 4 }],
    pageSetup: {
      paperSize: 9, // A4
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.35, right: 0.35, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 }
    }
  });

  const colCount = isSolo ? 6 : 9;
  const lastColLetter = isSolo ? 'F' : 'I';

  const totalParticipants = teams.reduce((sum, t) => sum + getParticipantRowsForTeam(t).length, 0);
  const datasetLabel =
    datasetMode === 'rsvp_confirmed'
      ? `RSVP CONFIRMED ATTENDANCE${snapshotVersion ? ` (Snapshot v${snapshotVersion})` : ''}`
      : 'COMPLETE REGISTRATION ATTENDANCE SHEET';

  sheet.addRow([`${BRAND_NAME} — ${eventDisplay.toUpperCase()} — ${datasetLabel}`]);
  sheet.mergeCells(`A1:${lastColLetter}1`);
  const r1 = sheet.getRow(1);
  r1.height = 28;
  r1.getCell(1).font = { bold: true, size: 13, color: { argb: 'FFFACC15' } };
  r1.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  r1.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

  const metaLine = [
    `Schedule: ${eventMeta.timing || IDENTITY.festDates}`,
    `Venue: ${eventMeta.venue || 'HIET Ghaziabad Campus'}`,
    `Confirmed/Active Count: ${totalParticipants} Participant(s)` + (!isSolo ? ` across ${teams.length} Team(s)` : ''),
    `Generated: ${formatIstTimestamp(generatedAt)}`,
    filterSummary ? `Filters: ${filterSummary}` : ''
  ]
    .filter(Boolean)
    .join('  |  ');

  sheet.addRow([metaLine]);
  sheet.mergeCells(`A2:${lastColLetter}2`);
  const r2 = sheet.getRow(2);
  r2.height = 22;
  r2.getCell(1).font = { italic: true, size: 9.5, color: { argb: 'FF1E293B' } };
  r2.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  r2.getCell(1).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

  sheet.addRow(['Verify College ID Card before marking Present physically. Present & Signature fields remain blank for event-day check-in.']);
  sheet.mergeCells(`A3:${lastColLetter}3`);
  const r3 = sheet.getRow(3);
  r3.height = 18;
  r3.getCell(1).font = { size: 9, color: { argb: 'FF475569' } };
  r3.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

  const headers = isSolo
    ? ['S.No.', 'Participant Name', 'College', 'Mobile Number', 'Present', 'Signature']
    : ['S.No.', 'Team ID', 'Team Name', 'Participant Name', 'Participant Role', 'College', 'Mobile Number', 'Present', 'Signature'];

  const headerRow = sheet.addRow(headers);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF223668' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = THIN_BORDER;
  });

  if (teams.length === 0) {
    const emptyRow = sheet.addRow(['No eligible participants found in this dataset.']);
    sheet.mergeCells(`A${emptyRow.number}:${lastColLetter}${emptyRow.number}`);
    emptyRow.height = 24;
    emptyRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
    emptyRow.getCell(1).font = { italic: true, size: 10, color: { argb: 'FF64748B' } };
  } else if (isSolo) {
    let serial = 0;
    teams.forEach((t, tIdx) => {
      const plist = getParticipantRowsForTeam(t);
      const fill =
        tIdx % 2 === 1
          ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
          : { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
      plist.forEach((p) => {
        serial += 1;
        const r = sheet.addRow([
          serial,
          sanitizeSpreadsheetCell(p.name),
          sanitizeSpreadsheetCell(p.college || t.college || '-'),
          sanitizeSpreadsheetCell(p.mobile || '-'),
          '',
          ''
        ]);
        r.height = 22;
        r.eachCell((cell, colNo) => {
          cell.fill = fill;
          cell.border = THIN_BORDER;
          cell.alignment = {
            horizontal: [1, 4, 5, 6].includes(colNo) ? 'center' : 'left',
            vertical: 'middle',
            wrapText: true
          };
          if (colNo === 2) cell.font = { bold: true, size: 10, color: { argb: 'FF0F172A' } };
        });
      });
    });
  } else {
    teams.forEach((team, tIdx) => {
      const plist = getParticipantRowsForTeam(team);
      const fill =
        tIdx % 2 === 1
          ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
          : { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };

      const startRow = sheet.rowCount + 1;
      const endRow = startRow + plist.length - 1;

      plist.forEach((p, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === plist.length - 1;
        const row = sheet.addRow([
          isFirst ? tIdx + 1 : '',
          isFirst ? sanitizeSpreadsheetCell(team.teamId) : '',
          isFirst ? sanitizeSpreadsheetCell(team.teamName) : '',
          sanitizeSpreadsheetCell(p.name),
          sanitizeSpreadsheetCell(p.role || (p.isLeader ? 'Leader' : 'Member')),
          sanitizeSpreadsheetCell(p.college || team.college || '-'),
          sanitizeSpreadsheetCell(p.mobile || '-'),
          '',
          ''
        ]);
        row.height = 22;
        row.eachCell((cell, colNo) => {
          cell.fill = fill;
          cell.border = isLast ? TEAM_BOTTOM_BORDER : THIN_BORDER;
          cell.alignment = {
            horizontal: [1, 2, 5, 7, 8, 9].includes(colNo) ? 'center' : 'left',
            vertical: 'middle',
            wrapText: true
          };
          if (colNo === 2 && isFirst) cell.font = { bold: true, size: 9.5, color: { argb: 'FF223668' } };
          if (colNo === 4) cell.font = { bold: Boolean(p.isLeader), size: 10, color: { argb: 'FF0F172A' } };
        });
      });

      if (endRow > startRow) {
        ['A', 'B', 'C'].forEach((colLetter) => {
          sheet.mergeCells(`${colLetter}${startRow}:${colLetter}${endRow}`);
        });
      }
    });
  }

  const widths = isSolo
    ? [7, 26, 32, 15, 11, 18]
    : [7, 18, 22, 24, 15, 28, 15, 10, 17];
  sheet.columns.forEach((col, i) => {
    col.width = widths[i] || 16;
  });

  if (colCount > 0) {
    sheet.pageSetup.printArea = `A1:${lastColLetter}${Math.max(sheet.rowCount, 5)}`;
  }

  return workbook;
};

/**
 * Build comprehensive 7-worksheet RSVP Data Export workbook (Section 19).
 * Restricts sensitive admin audit identifiers cleanly when `includeSensitiveAudit === false` (Coordinator scope).
 */
const buildRsvpExportWorkbook = async ({
  scopeLabel = 'All Events',
  rows = [],
  verificationLogs = [],
  modificationLogs = [],
  includeSensitiveAudit = true
}) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `${BRAND_NAME} RSVP Export`;
  workbook.created = new Date();

  const styleSheet = (sheet, title, headers) => {
    const lastLetter = String.fromCharCode(64 + headers.length);
    sheet.addRow([`${BRAND_NAME} — ${title} (${scopeLabel})`]);
    sheet.mergeCells(`A1:${lastLetter}1`);
    sheet.getRow(1).height = 26;
    sheet.getCell('A1').font = { bold: true, size: 12.5, color: { argb: 'FFFACC15' } };
    sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    sheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

    sheet.addRow([`Generated: ${formatIstTimestamp(new Date())}`]);
    sheet.mergeCells(`A2:${lastLetter}2`);
    sheet.getRow(2).height = 18;
    sheet.getCell('A2').font = { italic: true, size: 9, color: { argb: 'FF475569' } };
    sheet.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

    const hdr = sheet.addRow(headers);
    hdr.height = 23;
    hdr.eachCell((cell) => {
      cell.font = { bold: true, size: 9.5, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF223668' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = THIN_BORDER;
    });
    sheet.views = [{ state: 'frozen', ySplit: 3 }];
  };

  const applyWidths = (sheet, minWidths) => {
    sheet.columns.forEach((col, i) => {
      let max = minWidths[i] || 14;
      col.eachCell({ includeEmpty: false }, (cell, rowNo) => {
        if (rowNo <= 2) return;
        const len = String(cell.value || '').length + 3;
        if (len > max) max = len;
      });
      col.width = Math.min(max, 42);
    });
  };

  // 1. RSVP Summary (Team-Wise)
  const summarySheet = workbook.addWorksheet('RSVP Summary');
  styleSheet(summarySheet, 'Team-Wise RSVP Summary', [
    'Team ID',
    'Team Name',
    'Event Name',
    'Leader Name',
    'Leader Email',
    'Leader Mobile',
    'College',
    'Reg Size',
    'Confirmed Count',
    'Not Attending',
    'Replaced',
    'RSVP Round',
    'RSVP Status',
    'Eligibility Status',
    'Email Status',
    'Last Response At'
  ]);

  rows.forEach(({ team, rsvp }) => {
    const r = summarySheet.addRow([
      sanitizeSpreadsheetCell(team.teamId),
      sanitizeSpreadsheetCell(team.teamName),
      sanitizeSpreadsheetCell(getEventDisplay(team.event)),
      sanitizeSpreadsheetCell(team.leader?.name),
      sanitizeSpreadsheetCell(team.leader?.email),
      sanitizeSpreadsheetCell(team.leader?.mobile),
      sanitizeSpreadsheetCell(team.college),
      team.teamSize || 1,
      rsvp?.confirmedParticipantCount || 0,
      rsvp?.notAttendingCount || 0,
      rsvp?.replacementCount || 0,
      rsvp?.currentRound || 0,
      sanitizeSpreadsheetCell(rsvp?.status || 'not_initiated'),
      sanitizeSpreadsheetCell(rsvp?.eligibilityStatus || 'pending_evaluation'),
      sanitizeSpreadsheetCell(rsvp?.lastEmailStatus || 'not_sent'),
      rsvp?.lastResponseAt ? formatIstTimestamp(rsvp.lastResponseAt) : '—'
    ]);
    r.eachCell((c) => {
      c.border = THIN_BORDER;
      c.alignment = { vertical: 'middle', wrapText: true };
    });
  });
  applyWidths(summarySheet, [16, 20, 22, 20, 24, 14, 24, 10, 12, 12, 10, 10, 16, 18, 14, 20]);

  // 2. Confirmed Participants
  const confirmedSheet = workbook.addWorksheet('Confirmed Participants');
  const participantHeaders = [
    'Team ID',
    'Team Name',
    'Event Name',
    'Participant Name',
    'Role',
    'Email',
    'Mobile',
    'College',
    'Course',
    'Year',
    'RSVP Status',
    'Replacement Status',
    'Confirmed Timestamp'
  ];
  styleSheet(confirmedSheet, 'Confirmed Attending Participants', participantHeaders);

  rows.forEach(({ team, rsvp }) => {
    const responses = Array.isArray(rsvp?.participantResponses) ? rsvp.participantResponses : [];
    responses
      .filter((p) => p.attendanceStatus === 'will_attend')
      .forEach((p) => {
        const s = p.currentMemberSnapshot || {};
        const r = confirmedSheet.addRow([
          sanitizeSpreadsheetCell(team.teamId),
          sanitizeSpreadsheetCell(team.teamName),
          sanitizeSpreadsheetCell(getEventDisplay(team.event)),
          sanitizeSpreadsheetCell(s.name),
          sanitizeSpreadsheetCell(p.participantRole),
          sanitizeSpreadsheetCell(s.email),
          sanitizeSpreadsheetCell(s.mobile),
          sanitizeSpreadsheetCell(s.college || team.college),
          sanitizeSpreadsheetCell(s.course || team.course),
          sanitizeSpreadsheetCell(s.year || team.year),
          'Confirmed Attending',
          sanitizeSpreadsheetCell(p.replacementStatus || 'none'),
          p.confirmedAt ? formatIstTimestamp(p.confirmedAt) : formatIstTimestamp(rsvp?.submittedAt)
        ]);
        r.eachCell((c) => {
          c.border = THIN_BORDER;
          c.alignment = { vertical: 'middle', wrapText: true };
        });
      });
  });
  applyWidths(confirmedSheet, [16, 20, 22, 22, 12, 24, 14, 24, 12, 12, 18, 16, 20]);

  // 3. Not Attending Participants
  const notAttendingSheet = workbook.addWorksheet('Not Attending Participants');
  styleSheet(notAttendingSheet, 'Participants Not Attending', participantHeaders);
  rows.forEach(({ team, rsvp }) => {
    const responses = Array.isArray(rsvp?.participantResponses) ? rsvp.participantResponses : [];
    responses
      .filter((p) => p.attendanceStatus === 'will_not_attend')
      .forEach((p) => {
        const s = p.currentMemberSnapshot || {};
        const r = notAttendingSheet.addRow([
          sanitizeSpreadsheetCell(team.teamId),
          sanitizeSpreadsheetCell(team.teamName),
          sanitizeSpreadsheetCell(getEventDisplay(team.event)),
          sanitizeSpreadsheetCell(s.name),
          sanitizeSpreadsheetCell(p.participantRole),
          sanitizeSpreadsheetCell(s.email),
          sanitizeSpreadsheetCell(s.mobile),
          sanitizeSpreadsheetCell(s.college || team.college),
          sanitizeSpreadsheetCell(s.course || team.course),
          sanitizeSpreadsheetCell(s.year || team.year),
          'Not Attending',
          sanitizeSpreadsheetCell(p.replacementStatus || 'none'),
          p.confirmedAt ? formatIstTimestamp(p.confirmedAt) : '—'
        ]);
        r.eachCell((c) => {
          c.border = THIN_BORDER;
          c.alignment = { vertical: 'middle', wrapText: true };
        });
      });
  });
  applyWidths(notAttendingSheet, [16, 20, 22, 22, 12, 24, 14, 24, 12, 12, 18, 16, 20]);

  // 4. Pending RSVP
  const pendingSheet = workbook.addWorksheet('Pending RSVP');
  styleSheet(pendingSheet, 'Teams Awaiting RSVP Submission', [
    'Team ID',
    'Team Name',
    'Event Name',
    'Leader Name',
    'Leader Email',
    'Leader Mobile',
    'College',
    'Team Size',
    'Current Round',
    'RSVP Status',
    'Last Email Status'
  ]);
  rows
    .filter(({ rsvp }) => !rsvp?.initialSubmittedAt)
    .forEach(({ team, rsvp }) => {
      const r = pendingSheet.addRow([
        sanitizeSpreadsheetCell(team.teamId),
        sanitizeSpreadsheetCell(team.teamName),
        sanitizeSpreadsheetCell(getEventDisplay(team.event)),
        sanitizeSpreadsheetCell(team.leader?.name),
        sanitizeSpreadsheetCell(team.leader?.email),
        sanitizeSpreadsheetCell(team.leader?.mobile),
        sanitizeSpreadsheetCell(team.college),
        team.teamSize || 1,
        rsvp?.currentRound || 0,
        sanitizeSpreadsheetCell(rsvp?.status || 'not_initiated'),
        sanitizeSpreadsheetCell(rsvp?.lastEmailStatus || 'not_sent')
      ]);
      r.eachCell((c) => {
        c.border = THIN_BORDER;
        c.alignment = { vertical: 'middle', wrapText: true };
      });
    });
  applyWidths(pendingSheet, [16, 20, 22, 20, 24, 14, 24, 10, 12, 16, 16]);

  // 5. Replacement History
  const replacementSheet = workbook.addWorksheet('Replacement History');
  const repHeaders = includeSensitiveAudit
    ? ['Team ID', 'Event Name', 'Change Type', 'Previous Member', 'Previous Email', 'Updated Member', 'Updated Email', 'Modified By', 'Reason', 'Modified At']
    : ['Team ID', 'Event Name', 'Change Type', 'Previous Member', 'Previous Email', 'Updated Member', 'Updated Email', 'Modified At'];
  styleSheet(replacementSheet, 'Team Replacement & Modification History', repHeaders);
  modificationLogs.forEach((log) => {
    const baseCols = [
      sanitizeSpreadsheetCell(log.teamId),
      sanitizeSpreadsheetCell(getEventDisplay(log.eventId)),
      sanitizeSpreadsheetCell(log.modificationType),
      sanitizeSpreadsheetCell(log.previousData?.name || '—'),
      sanitizeSpreadsheetCell(log.previousData?.email || '—'),
      sanitizeSpreadsheetCell(log.updatedData?.name || '—'),
      sanitizeSpreadsheetCell(log.updatedData?.email || '—')
    ];
    if (includeSensitiveAudit) {
      baseCols.push(
        sanitizeSpreadsheetCell(log.modifiedBy),
        sanitizeSpreadsheetCell(log.modificationReason || '—')
      );
    }
    baseCols.push(formatIstTimestamp(log.modifiedAt));
    const r = replacementSheet.addRow(baseCols);
    r.eachCell((c) => {
      c.border = THIN_BORDER;
      c.alignment = { vertical: 'middle', wrapText: true };
    });
  });
  applyWidths(replacementSheet, [16, 20, 18, 20, 22, 20, 22, 20, 24, 20]);

  // 6. Administrative Review
  const reviewSheet = workbook.addWorksheet('Administrative Review');
  styleSheet(reviewSheet, 'Teams Requiring Administrative Review', [
    'Team ID',
    'Team Name',
    'Event Name',
    'Leader Name',
    'Leader Email',
    'Eligibility Status',
    'Confirmed Count',
    'Flag Reasons',
    'Reviewed By'
  ]);
  rows
    .filter(({ rsvp }) => rsvp?.eligibilityStatus === 'requires_admin_review' || rsvp?.eligibilityStatus === 'ineligible')
    .forEach(({ team, rsvp }) => {
      const r = reviewSheet.addRow([
        sanitizeSpreadsheetCell(team.teamId),
        sanitizeSpreadsheetCell(team.teamName),
        sanitizeSpreadsheetCell(getEventDisplay(team.event)),
        sanitizeSpreadsheetCell(team.leader?.name),
        sanitizeSpreadsheetCell(team.leader?.email),
        sanitizeSpreadsheetCell(rsvp.eligibilityStatus),
        rsvp.confirmedParticipantCount || 0,
        sanitizeSpreadsheetCell((rsvp.adminReviewReasons || []).join(' | ')),
        includeSensitiveAudit ? sanitizeSpreadsheetCell(rsvp.adminReviewedBy || 'Pending') : 'Admin Scope'
      ]);
      r.eachCell((c) => {
        c.border = THIN_BORDER;
        c.alignment = { vertical: 'middle', wrapText: true };
      });
    });
  applyWidths(reviewSheet, [16, 20, 22, 20, 24, 20, 14, 38, 18]);

  // 7. Verification History
  const verificationSheet = workbook.addWorksheet('Verification History');
  styleSheet(verificationSheet, 'RSVP Verification & Acknowledgment History', [
    'Team ID',
    'Event Name',
    'Round',
    'Verification Status',
    'Timestamp',
    'Notes'
  ]);
  verificationLogs.forEach((v) => {
    const r = verificationSheet.addRow([
      sanitizeSpreadsheetCell(v.teamId),
      sanitizeSpreadsheetCell(getEventDisplay(v.eventId)),
      v.roundNumber,
      sanitizeSpreadsheetCell(v.verificationStatus),
      formatIstTimestamp(v.acknowledgedAt),
      sanitizeSpreadsheetCell(v.notes || '—')
    ]);
    r.eachCell((c) => {
      c.border = THIN_BORDER;
      c.alignment = { vertical: 'middle', wrapText: true };
    });
  });
  applyWidths(verificationSheet, [16, 22, 10, 20, 22, 34]);

  return workbook;
};

module.exports = {
  buildAttendanceWorkbook,
  buildRsvpExportWorkbook
};
