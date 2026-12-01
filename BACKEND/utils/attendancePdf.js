const PDFDocument = require('pdfkit');
const { BRAND_NAME, IDENTITY, getEventDisplay } = require('./mailer');
const { EVENT_CATALOG } = require('./eventCatalog');

const PAGE_WIDTH = 841.89; // A4 Landscape width (pt)
const PAGE_HEIGHT = 595.28; // A4 Landscape height (pt)
const MARGIN_X = 30;
const MARGIN_TOP = 24;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 781.89 pt
const FOOTER_Y = PAGE_HEIGHT - 24; // 571.28 pt
const PAGE_BOTTOM_LIMIT = PAGE_HEIGHT - 44; // 551.28 pt
const TABLE_HEADER_HEIGHT = 24;
const BASE_MEMBER_ROW_HEIGHT = 22;
// bottom: 0 prevents PDFKit from auto-adding extra blank pages when stamping footers near the bottom edge
const LANDSCAPE_PAGE_OPTIONS = {
  size: 'A4',
  layout: 'landscape',
  margins: { top: MARGIN_TOP, bottom: 0, left: MARGIN_X, right: MARGIN_X }
};

const COLUMNS = [
  { key: 'sno', label: 'S.No', width: 36, align: 'center' },
  { key: 'teamId', label: 'Team ID', width: 112, align: 'center' },
  { key: 'teamName', label: 'Team Name & College', width: 210, align: 'left' },
  { key: 'participant', label: 'Participant Name', width: 192, align: 'left' },
  { key: 'mobile', label: 'Mobile No.', width: 82, align: 'center' },
  { key: 'present', label: 'Present', width: 48, align: 'center' },
  { key: 'signature', label: 'Signature', width: CONTENT_WIDTH - (36 + 112 + 210 + 192 + 82 + 48), align: 'center' }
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
 * Flatten team leader and additional members into deterministic participant rows.
 */
const buildTeamParticipants = (team) => {
  const list = [];
  const leaderName = cleanText(team?.leader?.name, 'Team Leader');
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
 * Compute column X offsets cleanly once from COLUMNS widths.
 */
const getColumnPositions = () => {
  let cursorX = MARGIN_X;
  return COLUMNS.map((col) => {
    const entry = { ...col, x: cursorX };
    cursorX += col.width;
    return entry;
  });
};

/**
 * Build a print-ready A4 Landscape Attendance & Verification PDF Buffer for a single fest event.
 * Strictly keeps every team intact on a single page (never splitting a team's members across page boundaries).
 */
const buildAttendanceSheetPdf = ({
  teams = [],
  eventId,
  coordinatorName = '',
  filterSummary = ''
}) =>
  new Promise((resolve, reject) => {
    try {
      const eventDisplay = cleanText(getEventDisplay(eventId), 'Festival Arena');
      const eventUpper = eventDisplay.toUpperCase();
      const eventMeta = EVENT_CATALOG[eventId] || {};
      const scheduleTiming = cleanText(eventMeta.timing, IDENTITY.festDates || '05-06 Feb 2027');
      const venueText = cleanText(eventMeta.venue, 'HIET Ghaziabad Campus');
      const teamSizeRule = cleanText(eventMeta.teamSizeRule, 'As per Event Rules');
      const safeCoordName = cleanText(coordinatorName, 'Event Coordinator');
      const safeFilterSummary = cleanText(filterSummary);

      const totalTeams = teams.length;
      const totalParticipants = teams.reduce(
        (sum, t) => sum + buildTeamParticipants(t).length,
        0
      );

      const doc = new PDFDocument({
        ...LANDSCAPE_PAGE_OPTIONS,
        bufferPages: true,
        info: {
          Title: `${BRAND_NAME} - ${eventDisplay} Attendance Sheet`,
          Author: `${BRAND_NAME} (${IDENTITY.club})`,
          Subject: `Official Attendance & Verification Sheet for ${eventDisplay}`,
          Creator: 'CROSSROADS 2027 Coordinator Portal'
        }
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      const colPositions = getColumnPositions();
      const colByKey = Object.fromEntries(colPositions.map((c) => [c.key, c]));

      const drawFirstPageHeader = () => {
        let y = MARGIN_TOP;

        // Festival Name Header
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(20)
          .text(BRAND_NAME, MARGIN_X, y, { width: CONTENT_WIDTH, align: 'center', lineBreak: false });
        y += 23;

        // Institute & Dates Subtitle
        doc
          .fillColor('#334155')
          .font('Helvetica')
          .fontSize(8.5)
          .text(
            `${cleanText(IDENTITY.institute)}  |  ${cleanText(IDENTITY.festDates, '05-06 Feb 2027')}`,
            MARGIN_X,
            y,
            { width: CONTENT_WIDTH, align: 'center', lineBreak: false }
          );
        y += 14;

        // Coordinator's Domain / Event Title right under Festival Name
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(13.5)
          .text(eventUpper, MARGIN_X, y, { width: CONTENT_WIDTH, align: 'center', lineBreak: false });
        y += 16;

        doc
          .fillColor('#1E293B')
          .font('Helvetica-Bold')
          .fontSize(9.5)
          .text('PARTICIPANT ATTENDANCE & VERIFICATION SHEET', MARGIN_X, y, {
            width: CONTENT_WIDTH,
            align: 'center',
            lineBreak: false
          });
        y += 14;

        // Two-Column Event Info & Count Box
        const boxHeight = 46;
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

        // Left Box Text
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(10.5)
          .text(`EVENT: ${eventUpper}`, MARGIN_X + 10, y + 7, {
            width: leftBoxW - 20,
            ellipsis: true,
            lineBreak: false
          });

        doc
          .fillColor('#1E293B')
          .font('Helvetica')
          .fontSize(8.2)
          .text(`Schedule: ${scheduleTiming}   |   Venue: ${venueText}`, MARGIN_X + 10, y + 21, {
            width: leftBoxW - 20,
            ellipsis: true,
            lineBreak: false
          });

        doc
          .fillColor('#475569')
          .font('Helvetica')
          .fontSize(8)
          .text(
            `Coordinator: ${safeCoordName}   |   Team Size: ${teamSizeRule}${
              safeFilterSummary ? `   |   Scope: ${safeFilterSummary}` : ''
            }`,
            MARGIN_X + 10,
            y + 33,
            {
              width: leftBoxW - 20,
              ellipsis: true,
              lineBreak: false
            }
          );

        // Right Box Counts
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(11)
          .text(`${totalTeams} ${totalTeams === 1 ? 'Team' : 'Teams'}`, dividerX + 8, y + 10, {
            width: rightBoxW - 16,
            align: 'center',
            lineBreak: false
          });

        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(11)
          .text(
            `${totalParticipants} ${totalParticipants === 1 ? 'Participant' : 'Participants'}`,
            dividerX + 8,
            y + 25,
            {
              width: rightBoxW - 16,
              align: 'center',
              lineBreak: false
            }
          );

        y += boxHeight + 7;

        // Volunteer / Coordinator Verification Instruction Strip
        doc
          .fillColor('#334155')
          .font('Helvetica-Oblique')
          .fontSize(8.2)
          .text(
            'Coordinator / Volunteer: Match each participant with valid College ID Card  ->  Tick Present box  ->  Collect participant signature.',
            MARGIN_X,
            y,
            { width: CONTENT_WIDTH, align: 'left', lineBreak: false }
          );
        y += 14;

        return y;
      };

      const drawContinuationHeader = () => {
        const y = MARGIN_TOP;
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(11)
          .text(`${BRAND_NAME}  |  ${eventUpper}`, MARGIN_X, y, {
            width: CONTENT_WIDTH * 0.65,
            align: 'left',
            lineBreak: false
          });

        doc
          .fillColor('#334155')
          .font('Helvetica-Bold')
          .fontSize(9.5)
          .text('Attendance & Verification Sheet (Cont.)', MARGIN_X + CONTENT_WIDTH * 0.65, y + 1, {
            width: CONTENT_WIDTH * 0.35,
            align: 'right',
            lineBreak: false
          });

        return y + 18;
      };

      const drawTableHeader = (y) => {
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
            .fontSize(9)
            .text(col.label, col.x + 4, y + 7, {
              width: col.width - 8,
              align: 'center',
              lineBreak: false
            });
        });

        doc.restore();
        return y + TABLE_HEADER_HEIGHT;
      };

      /**
       * Pre-measure exact height needed so a full team (all members + wrapped team/college name) stays undivided on one page.
       */
      const measureTeamLayout = (team, participants) => {
        const teamIdText = cleanText(team?.teamId, '-');
        const teamNameText = cleanText(team?.teamName, 'Team');
        const collegeText = cleanText(team?.college, '');

        doc.font('Helvetica-Bold').fontSize(8.5);
        const teamIdH = doc.heightOfString(teamIdText, { width: colByKey.teamId.width - 10 });

        doc.font('Helvetica-Bold').fontSize(8.5);
        const teamNameH = doc.heightOfString(teamNameText, { width: colByKey.teamName.width - 12 });

        let collegeH = 0;
        if (collegeText) {
          doc.font('Helvetica').fontSize(7.2);
          collegeH = doc.heightOfString(collegeText, { width: colByKey.teamName.width - 12 }) + 2;
        }

        const mergedMinH = Math.max(teamIdH, teamNameH + collegeH) + 10;

        const rowHeights = participants.map((p) => {
          const display = p.roleTag ? `${p.name} ${p.roleTag}` : p.name;
          doc.font(p.isLeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(8.5);
          const nameH = doc.heightOfString(display, { width: colByKey.participant.width - 12 });
          return Math.max(BASE_MEMBER_ROW_HEIGHT, nameH + 8);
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

      let cursorY = drawFirstPageHeader();
      cursorY = drawTableHeader(cursorY);

      let participantSerial = 0;
      let hasDrawnRowsOnPage = false;

      for (const team of teams) {
        const participants = buildTeamParticipants(team);
        const layout = measureTeamLayout(team, participants);

        // Enforce strict team atomicity: never split a team across page breaks
        if (hasDrawnRowsOnPage && cursorY + layout.totalHeight > PAGE_BOTTOM_LIMIT) {
          doc.addPage(LANDSCAPE_PAGE_OPTIONS);
          cursorY = drawContinuationHeader();
          cursorY = drawTableHeader(cursorY);
          hasDrawnRowsOnPage = false;
        }

        const teamStartY = cursorY;
        const teamEndY = teamStartY + layout.totalHeight;

        // Outer border for the complete team block
        doc
          .save()
          .lineWidth(0.85)
          .strokeColor('#0F172A')
          .rect(MARGIN_X, teamStartY, CONTENT_WIDTH, layout.totalHeight)
          .stroke();

        // Full-height vertical column borders
        doc.lineWidth(0.55).strokeColor('#334155');
        for (let c = 1; c < colPositions.length; c += 1) {
          doc
            .moveTo(colPositions[c].x, teamStartY)
            .lineTo(colPositions[c].x, teamEndY)
            .stroke();
        }

        // Merged Column: Team ID (vertically centered across full team block)
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(8.5);
        const idHeight = doc.heightOfString(layout.teamIdText, { width: colByKey.teamId.width - 10 });
        doc.text(
          layout.teamIdText,
          colByKey.teamId.x + 5,
          teamStartY + Math.max(4, (layout.totalHeight - idHeight) / 2),
          {
            width: colByKey.teamId.width - 10,
            align: 'center'
          }
        );

        // Merged Column: Team Name + College (vertically centered across full team block)
        const combinedTeamBlockH = layout.teamNameH + layout.collegeH;
        let teamTextY = teamStartY + Math.max(4, (layout.totalHeight - combinedTeamBlockH) / 2);
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text(layout.teamNameText, colByKey.teamName.x + 6, teamTextY, {
            width: colByKey.teamName.width - 12,
            align: 'left'
          });

        if (layout.collegeText) {
          teamTextY += layout.teamNameH + 1.5;
          doc
            .fillColor('#475569')
            .font('Helvetica')
            .fontSize(7.2)
            .text(layout.collegeText, colByKey.teamName.x + 6, teamTextY, {
              width: colByKey.teamName.width - 12,
              align: 'left'
            });
        }

        // Individual participant rows inside the team block
        let rowY = teamStartY;
        participants.forEach((participant, idx) => {
          const rowH = layout.rowHeights[idx];

          // Horizontal divider between members (skipping merged Team ID & Team Name columns)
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

          // S.No
          doc
            .fillColor('#0F172A')
            .font('Helvetica')
            .fontSize(8.5)
            .text(String(participantSerial), colByKey.sno.x + 3, rowY + (rowH - 9) / 2, {
              width: colByKey.sno.width - 6,
              align: 'center',
              lineBreak: false
            });

          // Participant Name (bold for Leader)
          doc
            .fillColor('#0F172A')
            .font(participant.isLeader ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(8.5);
          const fullNameStr = participant.roleTag
            ? `${participant.name} ${participant.roleTag}`
            : participant.name;
          const nameH = doc.heightOfString(fullNameStr, { width: colByKey.participant.width - 12 });
          doc.text(
            fullNameStr,
            colByKey.participant.x + 6,
            rowY + Math.max(3, (rowH - nameH) / 2),
            {
              width: colByKey.participant.width - 12,
              align: 'left'
            }
          );

          // Mobile No.
          doc
            .fillColor('#334155')
            .font('Helvetica')
            .fontSize(8)
            .text(participant.mobile || '-', colByKey.mobile.x + 4, rowY + (rowH - 8) / 2, {
              width: colByKey.mobile.width - 8,
              align: 'center',
              lineBreak: false
            });

          // Present Checkbox (crisp centered square box)
          const boxSize = 10;
          const checkX = colByKey.present.x + (colByKey.present.width - boxSize) / 2;
          const checkY = rowY + (rowH - boxSize) / 2;
          doc
            .lineWidth(0.9)
            .strokeColor('#0F172A')
            .rect(checkX, checkY, boxSize, boxSize)
            .stroke();

          rowY += rowH;
        });

        doc.restore();
        cursorY = teamEndY;
        hasDrawnRowsOnPage = true;
      }

      // Sign-Off & Tally Section at End of Sheet
      const signOffHeight = 52;
      if (cursorY + signOffHeight > PAGE_BOTTOM_LIMIT) {
        doc.addPage(LANDSCAPE_PAGE_OPTIONS);
        cursorY = drawContinuationHeader();
      }

      cursorY += 14;
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(9)
        .text(
          `Total Teams: ${totalTeams}      |      Total Participants: ${totalParticipants}      |      Present: ________ / ${totalParticipants}      |      Absent: ________`,
          MARGIN_X,
          cursorY,
          { width: CONTENT_WIDTH, align: 'left', lineBreak: false }
        );

      cursorY += 20;
      doc
        .fillColor('#1E293B')
        .font('Helvetica')
        .fontSize(8.8)
        .text(
          'Volunteer / Coordinator Name: _______________________________      Signature: _______________________________      Time: ______________',
          MARGIN_X,
          cursorY,
          { width: CONTENT_WIDTH, align: 'left', lineBreak: false }
        );

      // Stamp consistent Page X of Y footer across every page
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
          .fontSize(8)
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
  buildAttendanceSheetPdf
};
