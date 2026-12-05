const { BRAND_NAME, IDENTITY, EVENT_SIZE_LIMITS, getEventDisplay } = require('./mailer');
const { EVENT_CATALOG } = require('./eventCatalog');

const PAGE_WIDTH = 595.28; // A4 Portrait width (pt)
const PAGE_HEIGHT = 841.89; // A4 Portrait height (pt)
const MARGIN_X = 28;
const MARGIN_TOP = 24;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 539.28 pt
const FOOTER_Y = PAGE_HEIGHT - 24; // 817.89 pt
const PAGE_BOTTOM_LIMIT = PAGE_HEIGHT - 38; // 803.89 pt
const TABLE_HEADER_HEIGHT = 22;
const BASE_ROW_HEIGHT = 19;

// bottom: 0 prevents PDFKit from auto-adding extra blank pages when stamping footers near the bottom edge
const PORTRAIT_PAGE_OPTIONS = {
  size: 'A4',
  layout: 'portrait',
  margins: { top: MARGIN_TOP, bottom: 0, left: MARGIN_X, right: MARGIN_X }
};

const SOLO_COLUMNS = [
  { key: 'sno', label: 'S.No', width: 32, align: 'center' },
  { key: 'participant', label: 'Participant Name', width: 144, align: 'left' },
  { key: 'college', label: 'College', width: 147, align: 'left' },
  { key: 'mobile', label: 'Mobile No.', width: 72, align: 'center' },
  { key: 'present', label: 'Present', width: 42, align: 'center' },
  {
    key: 'signature',
    label: 'Signature',
    width: CONTENT_WIDTH - (32 + 144 + 147 + 72 + 42),
    align: 'center'
  }
];

const TEAM_COLUMNS = [
  { key: 'sno', label: 'S.No', width: 30, align: 'center' },
  { key: 'teamId', label: 'Team ID', width: 96, align: 'center' },
  { key: 'teamName', label: 'Team Name & College', width: 142, align: 'left' },
  { key: 'participant', label: 'Participant Name', width: 143, align: 'left' },
  { key: 'present', label: 'Present', width: 40, align: 'center' },
  {
    key: 'signature',
    label: 'Signature',
    width: CONTENT_WIDTH - (30 + 96 + 142 + 143 + 40),
    align: 'center'
  }
];

/**
 * Normalize strings into clean WinAnsi-compatible single-line text so built-in PDF fonts never emit missing-glyph boxes.
 */
const cleanText = (value, fallback = '') => {
  if (value === null || value === undefined) return fallback;
  const cleaned = String(value)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
};

/**
 * Determine whether an event is strictly solo (1 participant per registration).
 */
const isSoloParticipantEvent = (eventId) => {
  const catalogMeta = EVENT_CATALOG[eventId];
  if (catalogMeta && typeof catalogMeta.maxSize === 'number') {
    return catalogMeta.maxSize === 1;
  }
  const sizeLimits = EVENT_SIZE_LIMITS[eventId];
  return Array.isArray(sizeLimits) && sizeLimits[1] === 1;
};

/**
 * Flatten team leader and additional members into deterministic participant rows.
 */
const buildTeamParticipants = (team) => {
  if (Array.isArray(team?.confirmedParticipants) && team.confirmedParticipants.length > 0) {
    return team.confirmedParticipants.map((p) => ({
      name: cleanText(p.name, 'Participant'),
      roleTag: p.isLeader ? '(Leader)' : p.replacementStatus === 'replaced' ? '(Replaced)' : '',
      isLeader: Boolean(p.isLeader),
      mobile: cleanText(p.mobile, '-')
    }));
  }

  const list = [];
  const leaderName = cleanText(team?.leader?.name, 'Participant');
  const leaderMobile = cleanText(team?.leader?.mobile || team?.leader?.whatsapp, '-');
  list.push({
    name: leaderName,
    roleTag: '(Leader)',
    isLeader: true,
    mobile: leaderMobile
  });

  if (Array.isArray(team?.members)) {
    for (const member of team.members) {
      if (!member?.name) continue;
      list.push({
        name: cleanText(member.name),
        roleTag: '',
        isLeader: false,
        mobile: cleanText(member.mobile, '-')
      });
    }
  }
  return list;
};

/**
 * Compute column X offsets cleanly from active column definitions.
 */
const getColumnPositions = (columns) => {
  let cursorX = MARGIN_X;
  return columns.map((col) => {
    const entry = { ...col, x: cursorX };
    cursorX += col.width;
    return entry;
  });
};

const drawSerialNumber = (doc, col, serialNo, rowY, rowH) => {
  doc
    .fillColor('#0F172A')
    .font('Helvetica')
    .fontSize(8.2)
    .text(String(serialNo), col.x + 2, rowY + (rowH - 9) / 2, {
      width: col.width - 4,
      align: 'center',
      lineBreak: false
    });
};

const drawPresentCheckbox = (doc, col, rowY, rowH) => {
  const boxSize = 10;
  const checkX = col.x + (col.width - boxSize) / 2;
  const checkY = rowY + (rowH - boxSize) / 2;
  doc
    .lineWidth(0.9)
    .strokeColor('#0F172A')
    .rect(checkX, checkY, boxSize, boxSize)
    .stroke();
};

const drawTableHeader = (doc, colPositions, y) => {
  doc
    .save()
    .fillColor('#F1F5F9')
    .rect(MARGIN_X, y, CONTENT_WIDTH, TABLE_HEADER_HEIGHT)
    .fill()
    .lineWidth(0.9)
    .strokeColor('#0F172A')
    .rect(MARGIN_X, y, CONTENT_WIDTH, TABLE_HEADER_HEIGHT)
    .stroke();

  colPositions.forEach((col, idx) => {
    if (idx > 0) {
      doc
        .moveTo(col.x, y)
        .lineTo(col.x, y + TABLE_HEADER_HEIGHT)
        .stroke();
    }
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(col.label, col.x + 3, y + 6.5, {
        width: col.width - 6,
        align: 'center',
        lineBreak: false
      });
  });

  doc.restore();
  return y + TABLE_HEADER_HEIGHT;
};

/**
 * Render individual solo-event participant rows (no Team ID, no Team Name, no Leader tag).
 */
const renderSoloRows = ({ doc, teams, colPositions, colByKey, startY, startNextPage }) => {
  let cursorY = startY;
  let participantSerial = 0;
  let hasDrawnRowsOnPage = false;

  const measureSoloRow = (entry) => {
    const soloConfirmed = Array.isArray(entry?.confirmedParticipants) ? entry.confirmedParticipants[0] : null;
    const nameText = cleanText(soloConfirmed?.name || entry?.leader?.name, 'Participant');
    const collegeText = cleanText(soloConfirmed?.college || entry?.college, '-');
    const mobileText = cleanText(soloConfirmed?.mobile || entry?.leader?.mobile || entry?.leader?.whatsapp, '-');

    doc.font('Helvetica-Bold').fontSize(8.2);
    const nameH = doc.heightOfString(nameText, { width: colByKey.participant.width - 10 });

    doc.font('Helvetica').fontSize(7.2);
    const collegeH = doc.heightOfString(collegeText, { width: colByKey.college.width - 10 });

    const rowHeight = Math.max(BASE_ROW_HEIGHT, Math.max(nameH, collegeH) + 7);
    return { nameText, collegeText, mobileText, nameH, collegeH, rowHeight };
  };

  for (const entry of teams) {
    const layout = measureSoloRow(entry);

    if (hasDrawnRowsOnPage && cursorY + layout.rowHeight > PAGE_BOTTOM_LIMIT) {
      cursorY = startNextPage();
      hasDrawnRowsOnPage = false;
    }

    const rowY = cursorY;
    const rowH = layout.rowHeight;
    participantSerial += 1;

    doc
      .save()
      .lineWidth(0.75)
      .strokeColor('#0F172A')
      .rect(MARGIN_X, rowY, CONTENT_WIDTH, rowH)
      .stroke();

    doc.lineWidth(0.55).strokeColor('#334155');
    for (let c = 1; c < colPositions.length; c += 1) {
      doc
        .moveTo(colPositions[c].x, rowY)
        .lineTo(colPositions[c].x, rowY + rowH)
        .stroke();
    }

    drawSerialNumber(doc, colByKey.sno, participantSerial, rowY, rowH);

    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(8.2)
      .text(layout.nameText, colByKey.participant.x + 5, rowY + Math.max(3, (rowH - layout.nameH) / 2), {
        width: colByKey.participant.width - 10,
        align: 'left'
      });

    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(7.2)
      .text(layout.collegeText, colByKey.college.x + 5, rowY + Math.max(3, (rowH - layout.collegeH) / 2), {
        width: colByKey.college.width - 10,
        align: 'left'
      });

    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(7.8)
      .text(layout.mobileText, colByKey.mobile.x + 3, rowY + (rowH - 8) / 2, {
        width: colByKey.mobile.width - 6,
        align: 'center',
        lineBreak: false
      });

    drawPresentCheckbox(doc, colByKey.present, rowY, rowH);

    doc.restore();
    cursorY = rowY + rowH;
    hasDrawnRowsOnPage = true;
  }

  return cursorY;
};

/**
 * Render multi-member team blocks strictly keeping every full team undivided on a single page.
 */
const renderTeamBlocks = ({ doc, teams, colPositions, colByKey, startY, startNextPage }) => {
  let cursorY = startY;
  let participantSerial = 0;
  let hasDrawnRowsOnPage = false;

  const measureTeamLayout = (team, participants) => {
    const teamIdText = cleanText(team?.teamId, '-');
    const teamNameText = cleanText(team?.teamName, 'Team');
    const collegeText = cleanText(team?.college, '');

    doc.font('Helvetica-Bold').fontSize(8);
    const teamIdH = doc.heightOfString(teamIdText, { width: colByKey.teamId.width - 8 });

    doc.font('Helvetica-Bold').fontSize(8);
    const teamNameH = doc.heightOfString(teamNameText, { width: colByKey.teamName.width - 10 });

    let collegeH = 0;
    if (collegeText) {
      doc.font('Helvetica').fontSize(6.8);
      collegeH = doc.heightOfString(collegeText, { width: colByKey.teamName.width - 10 }) + 1.5;
    }

    const mergedMinH = Math.max(teamIdH, teamNameH + collegeH) + 8;

    const rowHeights = participants.map((p) => {
      const display = p.roleTag ? `${p.name} ${p.roleTag}` : p.name;
      doc.font(p.isLeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(8.2);
      const nameH = doc.heightOfString(display, { width: colByKey.participant.width - 10 });
      return Math.max(BASE_ROW_HEIGHT, nameH + 6);
    });

    const rawRowsSum = rowHeights.reduce((sum, h) => sum + h, 0);
    if (mergedMinH > rawRowsSum) {
      const extraPerRow = (mergedMinH - rawRowsSum) / rowHeights.length;
      for (let i = 0; i < rowHeights.length; i += 1) {
        rowHeights[i] += extraPerRow;
      }
    }

    const totalHeight = rowHeights.reduce((sum, h) => sum + h, 0);
    return {
      teamIdText,
      teamNameText,
      collegeText,
      teamNameH,
      collegeH,
      rowHeights,
      totalHeight
    };
  };

  for (const team of teams) {
    const participants = buildTeamParticipants(team);
    const layout = measureTeamLayout(team, participants);

    // Strict team atomicity: never split a team across page breaks
    if (hasDrawnRowsOnPage && cursorY + layout.totalHeight > PAGE_BOTTOM_LIMIT) {
      cursorY = startNextPage();
      hasDrawnRowsOnPage = false;
    }

    const teamStartY = cursorY;
    const teamEndY = teamStartY + layout.totalHeight;

    doc
      .save()
      .lineWidth(0.85)
      .strokeColor('#0F172A')
      .rect(MARGIN_X, teamStartY, CONTENT_WIDTH, layout.totalHeight)
      .stroke();

    doc.lineWidth(0.55).strokeColor('#334155');
    for (let c = 1; c < colPositions.length; c += 1) {
      doc
        .moveTo(colPositions[c].x, teamStartY)
        .lineTo(colPositions[c].x, teamEndY)
        .stroke();
    }

    // Merged Column: Team ID
    doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(8);
    const idHeight = doc.heightOfString(layout.teamIdText, { width: colByKey.teamId.width - 8 });
    doc.text(
      layout.teamIdText,
      colByKey.teamId.x + 4,
      teamStartY + Math.max(3, (layout.totalHeight - idHeight) / 2),
      {
        width: colByKey.teamId.width - 8,
        align: 'center'
      }
    );

    // Merged Column: Team Name & College
    const combinedTeamBlockH = layout.teamNameH + layout.collegeH;
    let teamTextY = teamStartY + Math.max(3, (layout.totalHeight - combinedTeamBlockH) / 2);
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(layout.teamNameText, colByKey.teamName.x + 5, teamTextY, {
        width: colByKey.teamName.width - 10,
        align: 'left'
      });

    if (layout.collegeText) {
      teamTextY += layout.teamNameH + 1.5;
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(6.8)
        .text(layout.collegeText, colByKey.teamName.x + 5, teamTextY, {
          width: colByKey.teamName.width - 10,
          align: 'left'
        });
    }

    // Individual member rows inside the merged team block
    let rowY = teamStartY;
    participants.forEach((participant, idx) => {
      const rowH = layout.rowHeights[idx];

      if (idx > 0) {
        doc
          .lineWidth(0.5)
          .strokeColor('#64748B')
          .moveTo(colByKey.sno.x, rowY)
          .lineTo(colByKey.teamId.x, rowY)
          .stroke()
          .moveTo(colByKey.participant.x, rowY)
          .lineTo(MARGIN_X + CONTENT_WIDTH, rowY)
          .stroke();
      }

      participantSerial += 1;
      drawSerialNumber(doc, colByKey.sno, participantSerial, rowY, rowH);

      doc
        .fillColor('#0F172A')
        .font(participant.isLeader ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(8.2);
      const fullNameStr = participant.roleTag
        ? `${participant.name} ${participant.roleTag}`
        : participant.name;
      const nameH = doc.heightOfString(fullNameStr, { width: colByKey.participant.width - 10 });
      doc.text(
        fullNameStr,
        colByKey.participant.x + 5,
        rowY + Math.max(2.5, (rowH - nameH) / 2),
        {
          width: colByKey.participant.width - 10,
          align: 'left'
        }
      );

      drawPresentCheckbox(doc, colByKey.present, rowY, rowH);
      rowY += rowH;
    });

    doc.restore();
    cursorY = teamEndY;
    hasDrawnRowsOnPage = true;
  }

  return cursorY;
};

/**
 * Build a print-ready A4 Portrait Attendance & Verification PDF Buffer for a single fest event.
 * Solo events omit Team ID, Team Name, and (Leader) labels; team events strictly keep every team undivided on one page.
 */
const buildAttendanceSheetPdf = ({
  teams = [],
  eventId,
  coordinatorName = '',
  filterSummary = '',
  datasetMode = 'complete',
  snapshotVersion = null,
  generatedAt = new Date()
}) =>
  new Promise((resolve, reject) => {
    try {
      // Lazy-load CommonJS pdfkit inside handler so unrelated backend routes never load PDF/font internals on cold start
      const PDFDocument = require('pdfkit');
      const eventDisplay = cleanText(getEventDisplay(eventId), 'Annual Fest Event');
      const eventUpper = eventDisplay.toUpperCase();
      const eventMeta = EVENT_CATALOG[eventId] || {};
      const isSoloEvent = isSoloParticipantEvent(eventId);
      const isRsvpConfirmed = datasetMode === 'rsvp_confirmed';
      const scheduleTiming = cleanText(eventMeta.timing, IDENTITY.festDates || '05-06 Feb 2027');
      const venueText = cleanText(eventMeta.venue, 'HIET Ghaziabad Campus');
      const teamSizeRule = cleanText(eventMeta.teamSizeRule, isSoloEvent ? 'Individual (1 Member)' : 'As per Rules');
      const safeCoordName = cleanText(coordinatorName, 'Event Coordinator');
      const safeFilterSummary = cleanText(filterSummary);
      const generatedIstStr = cleanText(
        new Date(generatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST'
      );

      const totalTeams = teams.length;
      const totalParticipants = isSoloEvent
        ? teams.length
        : teams.reduce((sum, t) => sum + buildTeamParticipants(t).length, 0);

      const activeColumns = isSoloEvent ? SOLO_COLUMNS : TEAM_COLUMNS;
      const colPositions = getColumnPositions(activeColumns);
      const colByKey = Object.fromEntries(colPositions.map((c) => [c.key, c]));

      const doc = new PDFDocument({
        ...PORTRAIT_PAGE_OPTIONS,
        bufferPages: true,
        info: {
          Title: `${BRAND_NAME} - ${eventDisplay} Attendance Sheet`,
          Author: `${BRAND_NAME} (${IDENTITY.club})`,
          Subject: `Official Portrait Attendance & Verification Sheet for ${eventDisplay}`,
          Creator: 'CROSSROADS 2k27 Coordinator Portal'
        }
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const drawFirstPageHeader = () => {
        let y = MARGIN_TOP;

        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(19)
          .text(BRAND_NAME, MARGIN_X, y, { width: CONTENT_WIDTH, align: 'center', lineBreak: false });
        y += 22;

        doc
          .fillColor('#334155')
          .font('Helvetica')
          .fontSize(8)
          .text(
            `${cleanText(IDENTITY.institute)}  |  ${cleanText(IDENTITY.festDates, '05-06 Feb 2027')}`,
            MARGIN_X,
            y,
            { width: CONTENT_WIDTH, align: 'center', lineBreak: false }
          );
        y += 12;

        doc
          .save()
          .lineWidth(1)
          .strokeColor('#0F172A')
          .moveTo(MARGIN_X, y)
          .lineTo(MARGIN_X + CONTENT_WIDTH, y)
          .stroke()
          .restore();
        y += 5;

        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(12.5)
          .text(eventUpper, MARGIN_X, y, { width: CONTENT_WIDTH, align: 'center', lineBreak: false });
        y += 15;

        doc
          .fillColor('#1E293B')
          .font('Helvetica-Bold')
          .fontSize(8.8)
          .text(
            isRsvpConfirmed
              ? `ATTENDANCE DATASET: RSVP CONFIRMED${snapshotVersion ? ` (SNAPSHOT v${snapshotVersion})` : ''}  |  PARTICIPANT ATTENDANCE SHEET`
              : 'PARTICIPANT ATTENDANCE & VERIFICATION SHEET',
            MARGIN_X,
            y,
            {
              width: CONTENT_WIDTH,
              align: 'center',
              lineBreak: false
            }
          );
        y += 13;

        const boxHeight = isRsvpConfirmed ? 48 : 40;
        const leftBoxW = Math.round(CONTENT_WIDTH * 0.68);
        const rightBoxW = CONTENT_WIDTH - leftBoxW;
        const dividerX = MARGIN_X + leftBoxW;

        doc
          .save()
          .lineWidth(0.95)
          .strokeColor('#0F172A')
          .rect(MARGIN_X, y, CONTENT_WIDTH, boxHeight)
          .stroke()
          .moveTo(dividerX, y)
          .lineTo(dividerX, y + boxHeight)
          .stroke()
          .restore();

        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(9.5)
          .text(`EVENT: ${eventUpper}`, MARGIN_X + 8, y + 6, {
            width: leftBoxW - 16,
            ellipsis: true,
            lineBreak: false
          });

        doc
          .fillColor('#1E293B')
          .font('Helvetica')
          .fontSize(7.5)
          .text(`${scheduleTiming}  |  Venue: ${venueText}`, MARGIN_X + 8, y + 18.5, {
            width: leftBoxW - 16,
            ellipsis: true,
            lineBreak: false
          });

        doc
          .fillColor('#475569')
          .font('Helvetica')
          .fontSize(7.2)
          .text(
            `Coord: ${safeCoordName}  |  ${teamSizeRule}${
              safeFilterSummary ? `  |  ${safeFilterSummary}` : ''
            }`,
            MARGIN_X + 8,
            y + 28.5,
            {
              width: leftBoxW - 16,
              ellipsis: true,
              lineBreak: false
            }
          );

        if (isRsvpConfirmed) {
          doc
            .fillColor('#0F172A')
            .font('Helvetica-Bold')
            .fontSize(7)
            .text(
              `Attendance Dataset: RSVP Confirmed  |  Confirmed Count: ${totalParticipants}  |  Generated: ${generatedIstStr}${snapshotVersion ? `  |  Snapshot v${snapshotVersion}` : ''}`,
              MARGIN_X + 8,
              y + 38,
              {
                width: leftBoxW - 16,
                ellipsis: true,
                lineBreak: false
              }
            );
        }

        if (isSoloEvent) {
          doc
            .fillColor('#0F172A')
            .font('Helvetica-Bold')
            .fontSize(11)
            .text(
              `${totalParticipants} ${totalParticipants === 1 ? 'Participant' : 'Participants'}`,
              dividerX + 6,
              y + 9,
              { width: rightBoxW - 12, align: 'center', lineBreak: false }
            );
          doc
            .fillColor('#334155')
            .font('Helvetica')
            .fontSize(7.5)
            .text('Solo / Individual Event', dividerX + 6, y + 24, {
              width: rightBoxW - 12,
              align: 'center',
              lineBreak: false
            });
        } else {
          doc
            .fillColor('#0F172A')
            .font('Helvetica-Bold')
            .fontSize(10.5)
            .text(`${totalTeams} ${totalTeams === 1 ? 'Team' : 'Teams'}`, dividerX + 6, y + 7, {
              width: rightBoxW - 12,
              align: 'center',
              lineBreak: false
            });

          doc
            .fillColor('#0F172A')
            .font('Helvetica-Bold')
            .fontSize(10.5)
            .text(
              `${totalParticipants} ${totalParticipants === 1 ? 'Participant' : 'Participants'}`,
              dividerX + 6,
              y + 22,
              { width: rightBoxW - 12, align: 'center', lineBreak: false }
            );
        }

        y += boxHeight + 5;

        doc
          .fillColor('#334155')
          .font('Helvetica-Oblique')
          .fontSize(7.8)
          .text(
            'Coordinator / Volunteer: Match each participant with valid College ID Card  ->  Tick Present box  ->  Take signature.',
            MARGIN_X,
            y,
            { width: CONTENT_WIDTH, align: 'left', lineBreak: false }
          );
        y += 12;

        return y;
      };

      const drawContinuationHeader = () => {
        const y = MARGIN_TOP;
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(10)
          .text(`${BRAND_NAME}  |  ${eventUpper}`, MARGIN_X, y, {
            width: CONTENT_WIDTH * 0.62,
            align: 'left',
            lineBreak: false
          });

        doc
          .fillColor('#334155')
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text('Attendance & Verification Sheet (Cont.)', MARGIN_X + CONTENT_WIDTH * 0.62, y + 1, {
            width: CONTENT_WIDTH * 0.38,
            align: 'right',
            lineBreak: false
          });

        return y + 14;
      };

      const startNextPage = () => {
        doc.addPage(PORTRAIT_PAGE_OPTIONS);
        const contY = drawContinuationHeader();
        return drawTableHeader(doc, colPositions, contY);
      };

      let cursorY = drawFirstPageHeader();
      cursorY = drawTableHeader(doc, colPositions, cursorY);

      cursorY = isSoloEvent
        ? renderSoloRows({ doc, teams, colPositions, colByKey, startY: cursorY, startNextPage })
        : renderTeamBlocks({ doc, teams, colPositions, colByKey, startY: cursorY, startNextPage });

      // Final Tally & Sign-Off Strip (sized cleanly within Portrait CONTENT_WIDTH)
      const signOffHeight = 38;
      if (cursorY + signOffHeight > PAGE_BOTTOM_LIMIT) {
        doc.addPage(PORTRAIT_PAGE_OPTIONS);
        cursorY = drawContinuationHeader();
      }

      cursorY += 10;
      const tallyPrefix = isSoloEvent
        ? `Total Participants: ${totalParticipants}`
        : `Total Teams: ${totalTeams}    |    Total Participants: ${totalParticipants}`;
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(
          `${tallyPrefix}    |    Present: ________ / ${totalParticipants}    |    Absent: ________`,
          MARGIN_X,
          cursorY,
          { width: CONTENT_WIDTH, align: 'left', lineBreak: false }
        );

      cursorY += 17;
      doc.fillColor('#1E293B').font('Helvetica').fontSize(8.2);
      doc.text('Coordinator / Volunteer: ______________________', MARGIN_X, cursorY, {
        width: 218,
        align: 'left',
        lineBreak: false
      });
      doc.text('Signature: ________________________', MARGIN_X + 224, cursorY, {
        width: 190,
        align: 'left',
        lineBreak: false
      });
      doc.text('Time: ____________', MARGIN_X + 422, cursorY, {
        width: CONTENT_WIDTH - 422,
        align: 'right',
        lineBreak: false
      });

      const pageRange = doc.bufferedPageRange();
      for (let i = 0; i < pageRange.count; i += 1) {
        doc.switchToPage(pageRange.start + i);
        doc
          .save()
          .lineWidth(0.5)
          .strokeColor('#CBD5E1')
          .moveTo(MARGIN_X, FOOTER_Y - 6)
          .lineTo(MARGIN_X + CONTENT_WIDTH, FOOTER_Y - 6)
          .stroke()
          .restore();
        doc
          .fillColor('#475569')
          .font('Helvetica')
          .fontSize(7.8)
          .text(
            `${BRAND_NAME}  |  ${eventDisplay}  |  Attendance & Verification Sheet  |  Page ${
              i + 1
            } of ${pageRange.count}`,
            MARGIN_X,
            FOOTER_Y,
            {
              width: CONTENT_WIDTH,
              align: 'center',
              lineBreak: false
            }
          );
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

module.exports = {
  buildAttendanceSheetPdf,
  isSoloParticipantEvent
};
