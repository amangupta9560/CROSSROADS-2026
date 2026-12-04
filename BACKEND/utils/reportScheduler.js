const mongoose = require('mongoose');
const SiteSetting = require('../models/SiteSetting');
const EventTeam = require('../models/EventTeam');
const { BRAND_NAME, IDENTITY, transporters } = require('./mailer');
const { enqueueEmail } = require('./emailWorker');
const {
  computeDetailedMeetingStats,
  buildDetailedReportEmailHtml
} = require('./registrationReportService');

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DEFAULT_SLOTS_IST = ['10:00', '13:00', '16:00'];
const DEFAULT_GRACE_MINUTES = 165;
const DEFAULT_PRIMARY_TO = 'kksnehapal@gmail.com';
const DEFAULT_CC_LIST = ['sharmakomal01712@gmail.com', 'ag0567688@gmail.com'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SLOT_FRIENDLY_LABELS = {
  '10:00': 'Morning 10:00 AM IST Briefing',
  '13:00': 'Afternoon 01:00 PM IST Briefing',
  '16:00': 'Evening 04:00 PM IST Briefing'
};

let schedulerInterval = null;
let startupTimer = null;
let isTickRunning = false;

/**
 * Compute current date, HH:MM slot string, and total minutes in IST (Asia/Kolkata, UTC+05:30).
 */
const getIstClockInfo = (date = new Date()) => {
  const istDate = new Date(date.getTime() + IST_OFFSET_MS);
  const year = istDate.getUTCFullYear();
  const month = String(istDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istDate.getUTCDate()).padStart(2, '0');
  const hour = istDate.getUTCHours();
  const minute = istDate.getUTCMinutes();
  const hourStr = String(hour).padStart(2, '0');
  const minStr = String(minute).padStart(2, '0');
  const dateStr = `${year}-${month}-${day}`;
  const timeStr = `${hourStr}:${minStr}`;
  const displayDate = new Date(date).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return {
    dateStr,
    timeStr,
    displayDate,
    hour,
    minute,
    totalMinutes: hour * 60 + minute
  };
};

const formatIstSlotLabel = (slot = '') => {
  if (SLOT_FRIENDLY_LABELS[slot]) return SLOT_FRIENDLY_LABELS[slot];
  const [hStr, mStr] = String(slot).split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return slot || 'Scheduled IST Briefing';
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period} IST Briefing`;
};

const parseSlotMinutes = (slot = '') => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(slot || '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
};

/**
 * Deduplicate and resolve ONE primary TO recipient + CC list keeping all stakeholders in one email.
 */
const resolveScheduledRecipients = (scheduleCfg = {}, overrides = null) => {
  const rawTo = overrides?.primaryToEmail ?? scheduleCfg?.primaryToEmail ?? DEFAULT_PRIMARY_TO;
  const rawCc = overrides?.ccEmails ?? scheduleCfg?.ccEmails ?? DEFAULT_CC_LIST;

  const cleanEmail = (val) => {
    const trimmed = String(val || '').trim();
    return EMAIL_REGEX.test(trimmed) ? trimmed : '';
  };

  let primaryTo = cleanEmail(rawTo);
  const ccListRaw = (Array.isArray(rawCc) ? rawCc : String(rawCc || '').split(/[,;\n]+/))
    .map(cleanEmail)
    .filter(Boolean);

  const seen = new Set();
  const dedupedCc = [];

  if (!primaryTo && ccListRaw.length > 0) {
    primaryTo = ccListRaw[0];
  }
  if (!primaryTo) {
    primaryTo = DEFAULT_PRIMARY_TO;
  }
  seen.add(primaryTo.toLowerCase());

  ccListRaw.forEach((em) => {
    const lower = em.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      dedupedCc.push(em);
    }
  });

  if (dedupedCc.length === 0 && !overrides?.ccEmails) {
    DEFAULT_CC_LIST.forEach((fallback) => {
      const lower = fallback.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        dedupedCc.push(fallback);
      }
    });
  }

  return {
    toEmails: [primaryTo],
    ccEmails: dedupedCc
  };
};

/**
 * Compute the next upcoming scheduled IST slot timestamp/label for Admin Dashboard visibility.
 */
const getNextScheduledSlotInfo = (scheduleCfg = {}) => {
  const slots =
    Array.isArray(scheduleCfg?.scheduleSlotsIst) && scheduleCfg.scheduleSlotsIst.length > 0
      ? scheduleCfg.scheduleSlotsIst
      : DEFAULT_SLOTS_IST;
  const { totalMinutes } = getIstClockInfo();
  const parsed = slots
    .map((s) => ({ slot: s, mins: parseSlotMinutes(s) }))
    .filter((item) => item.mins !== null)
    .sort((a, b) => a.mins - b.mins);

  if (parsed.length === 0) return null;
  const upcomingToday = parsed.find((item) => item.mins > totalMinutes);
  const nextItem = upcomingToday || parsed[0];
  return {
    slot: nextItem.slot,
    dayLabel: upcomingToday ? 'Today' : 'Tomorrow',
    label: formatIstSlotLabel(nextItem.slot)
  };
};

/**
 * Generate the full detailed registration + event-wise + college-wise Executive Briefing email
 * with attached multi-sheet Excel workbook, sending ONE email to `toEmails` with `ccEmails`.
 */
const dispatchScheduledDailyReport = async ({
  slotKey = '',
  slotLabel = '',
  triggeredBy = 'manual',
  overrides = null,
  remarks = '',
  previewHtmlOnly = false
} = {}) => {
  const settings = await SiteSetting.getSettings({ bypassCache: true });
  const scheduleCfg = settings.dailyReportSchedule || {};
  const istNow = getIstClockInfo();

  const resolvedSlotLabel = slotLabel || `On-Demand Briefing (${istNow.timeStr} IST)`;
  const resolvedRecipients = resolveScheduledRecipients(scheduleCfg, overrides);
  const attachExcel = overrides?.includeExcel ?? scheduleCfg.includeExcel ?? true;
  const includeEventWiseDetails =
    overrides?.includeEventWiseDetails ?? scheduleCfg.includeEventWiseDetails ?? true;
  const includeAllEvents = overrides?.includeAllEvents ?? scheduleCfg.includeAllEvents ?? true;

  const teams = await EventTeam.find({}).sort({ appliedAt: -1 }).lean();
  const stats = computeDetailedMeetingStats(teams, {
    includeAllCatalogEvents: Boolean(includeAllEvents)
  });

  const html = buildDetailedReportEmailHtml({
    teams,
    stats,
    badgeText: 'DIRECTOR MEETING & DAILY BRIEFING',
    salutation: 'Respected Director Sir, HOD & Core Committee,',
    scopeLabel: 'All Events & Participating Colleges',
    remarks:
      remarks ||
      `Automated ${resolvedSlotLabel} containing complete registration totals, participating colleges, event-wise seat/team counts, and multi-sheet Excel workbook.`,
    reportType: 'director_meeting_dossier',
    scheduleSlotLabel: resolvedSlotLabel,
    attachExcel,
    includeRosterTable: teams.length > 0 && teams.length <= 60,
    includeEventWiseDetails
  });

  const attachmentFilename = `CROSSROADS_2k27_Full_Meeting_Report_${istNow.dateStr}.xlsx`;
  const subject = `${BRAND_NAME} – Daily Meeting Dossier (${resolvedSlotLabel}) [${istNow.displayDate}]`;

  if (previewHtmlOnly) {
    return {
      success: true,
      previewHtmlOnly: true,
      html,
      subject,
      attachmentFilename,
      to: resolvedRecipients.toEmails,
      cc: resolvedRecipients.ccEmails,
      teamsCount: stats.totalTeams,
      studentsCount: stats.totalStudents,
      collegesCount: stats.totalColleges,
      activeEventsCount: stats.activeEventsCount,
      stats
    };
  }

  const emailResult = await enqueueEmail(
    {
      category: triggeredBy === 'manual' ? 'stakeholder_report' : 'daily_scheduled_report',
      to: resolvedRecipients.toEmails,
      cc: resolvedRecipients.ccEmails,
      replyTo: IDENTITY.email,
      subject,
      html,
      hasAttachment: Boolean(attachExcel),
      attachmentFilename,
      reportParams: attachExcel
        ? {
            attachExcel: true,
            filterInput: {},
            scopeLabel: 'All Events & Colleges'
          }
        : null
    },
    { sendImmediately: true }
  );

  await SiteSetting.findOneAndUpdate(
    { key: 'global_settings' },
    {
      $set: {
        'dailyReportSchedule.lastDispatchedAt': new Date(),
        ...(slotKey ? { 'dailyReportSchedule.lastDispatchedSlotKey': slotKey } : {}),
        'dailyReportSchedule.lastDispatchedSlotLabel': resolvedSlotLabel,
        'dailyReportSchedule.lastDispatchStatus': emailResult.success ? 'sent' : 'failed',
        'dailyReportSchedule.lastDispatchError': emailResult.success ? '' : String(emailResult.error || '')
      }
    }
  );
  SiteSetting.invalidateCache();

  return {
    success: Boolean(emailResult.success),
    error: emailResult.error || '',
    sentVia: emailResult.sentVia || '',
    logId: emailResult.log?._id,
    to: resolvedRecipients.toEmails,
    cc: resolvedRecipients.ccEmails,
    subject,
    slotLabel: resolvedSlotLabel,
    attachmentFilename,
    teamsCount: stats.totalTeams,
    studentsCount: stats.totalStudents,
    collegesCount: stats.totalColleges,
    activeEventsCount: stats.activeEventsCount
  };
};

const rollbackFailedSlotClaim = async (slotKey, errorMsg = '') => {
  await SiteSetting.findOneAndUpdate(
    { key: 'global_settings' },
    {
      $pull: { 'dailyReportSchedule.sentSlotHistory': slotKey },
      $set: {
        'dailyReportSchedule.lastDispatchStatus': 'failed',
        'dailyReportSchedule.lastDispatchError': String(errorMsg || 'Dispatch failed').slice(0, 500)
      }
    }
  ).catch(() => {});
  SiteSetting.invalidateCache();
};

/**
 * Inspect scheduler environment readiness (without exposing secrets) for Admin Dashboard diagnostics.
 */
const getSchedulerEnvironmentStatus = (scheduleCfg = {}) => {
  const istNow = getIstClockInfo();
  const configuredSlots =
    Array.isArray(scheduleCfg?.scheduleSlotsIst) && scheduleCfg.scheduleSlotsIst.length > 0
      ? scheduleCfg.scheduleSlotsIst
      : DEFAULT_SLOTS_IST;
  const sentSet = new Set(Array.isArray(scheduleCfg?.sentSlotHistory) ? scheduleCfg.sentSlotHistory : []);
  const sentTodaySlots = configuredSlots.filter((s) => sentSet.has(`${istNow.dateStr}_${s}`));
  const dueUnsentSlots = configuredSlots.filter((s) => {
    const mins = parseSlotMinutes(s);
    if (mins === null) return false;
    const diff = istNow.totalMinutes - mins;
    return diff >= 0 && diff <= DEFAULT_GRACE_MINUTES && !sentSet.has(`${istNow.dateStr}_${s}`);
  });

  return {
    isServerless: Boolean(process.env.VERCEL),
    inProcessSchedulerActive: Boolean(schedulerInterval),
    cronSecretConfigured: Boolean(String(process.env.CRON_SECRET || '').trim()),
    smtpConfigured: transporters.length > 0,
    smtpCount: transporters.length,
    graceMinutes: DEFAULT_GRACE_MINUTES,
    istDateStr: istNow.dateStr,
    istDisplayDate: istNow.displayDate,
    istTimeStr: istNow.timeStr,
    sentTodaySlots,
    dueUnsentSlots
  };
};

/**
 * Check active IST time slots (default 10:00, 13:00, 16:00 IST) and atomically claim & dispatch
 * any due daily report once per day+slot across both in-process timers and serverless cron triggers.
 */
const checkAndRunDueScheduledReports = async ({
  forcedSlot = null,
  force = false,
  graceMinutes = DEFAULT_GRACE_MINUTES,
  triggeredBy = 'cron_scheduler'
} = {}) => {
  if (mongoose.connection.readyState !== 1) {
    return { skipped: true, reason: 'database_not_connected' };
  }
  if (isTickRunning && !force) {
    return { skipped: true, reason: 'scheduler_tick_busy' };
  }

  isTickRunning = true;
  try {
    const settings = await SiteSetting.getSettings({ bypassCache: true });
    const scheduleCfg = settings.dailyReportSchedule || {};

    if (!force && scheduleCfg.enabled === false) {
      return { skipped: true, reason: 'schedule_disabled' };
    }

    const istNow = getIstClockInfo();
    const configuredSlots =
      Array.isArray(scheduleCfg.scheduleSlotsIst) && scheduleCfg.scheduleSlotsIst.length > 0
        ? scheduleCfg.scheduleSlotsIst
        : DEFAULT_SLOTS_IST;

    const candidateSlots = forcedSlot ? [forcedSlot] : configuredSlots;
    const dueSlots = [];

    for (const slot of candidateSlots) {
      const slotMins = parseSlotMinutes(slot);
      if (slotMins === null) continue;

      if (force) {
        dueSlots.push(slot);
        continue;
      }

      const diff = istNow.totalMinutes - slotMins;
      if (diff >= 0 && diff <= graceMinutes) {
        dueSlots.push(slot);
      } else if (forcedSlot) {
        dueSlots.push(slot);
      }
    }

    if (dueSlots.length === 0) {
      return { skipped: true, reason: 'no_due_slot', istTime: istNow.timeStr };
    }

    const dispatches = [];
    for (const slot of dueSlots) {
      const slotKey = `${istNow.dateStr}_${slot}`;
      const slotLabel = formatIstSlotLabel(slot);
      let claimedLock = false;

      if (!force) {
        const claimed = await SiteSetting.findOneAndUpdate(
          {
            key: 'global_settings',
            'dailyReportSchedule.enabled': { $ne: false },
            'dailyReportSchedule.sentSlotHistory': { $ne: slotKey }
          },
          {
            $push: {
              'dailyReportSchedule.sentSlotHistory': {
                $each: [slotKey],
                $slice: -60
              }
            },
            $set: {
              'dailyReportSchedule.lastDispatchedSlotKey': slotKey,
              'dailyReportSchedule.lastDispatchedSlotLabel': slotLabel,
              'dailyReportSchedule.lastDispatchedAt': new Date(),
              'dailyReportSchedule.lastDispatchStatus': 'running',
              'dailyReportSchedule.lastDispatchError': ''
            }
          },
          { new: true }
        );

        if (!claimed) {
          dispatches.push({ slotKey, skipped: true, reason: 'already_sent_for_slot' });
          continue;
        }
        claimedLock = true;
      }

      try {
        const result = await dispatchScheduledDailyReport({
          slotKey,
          slotLabel,
          triggeredBy
        });
        if (claimedLock && !result.success && !String(result.error || '').includes('after DATA')) {
          await rollbackFailedSlotClaim(slotKey, result.error);
        }
        dispatches.push({ slotKey, ...result });
      } catch (dispatchErr) {
        if (claimedLock && !String(dispatchErr.message || '').includes('after DATA')) {
          await rollbackFailedSlotClaim(slotKey, dispatchErr.message);
        }
        dispatches.push({ slotKey, success: false, error: dispatchErr.message || 'Dispatch failed' });
      }
    }

    return { ok: true, istTime: istNow.timeStr, dispatches };
  } catch (err) {
    console.error('[DailyReportScheduler] Tick error:', err);
    return { ok: false, error: err.message };
  } finally {
    isTickRunning = false;
  }
};

/**
 * Start background 30-second IST scheduler for automated 10:00 AM, 1:00 PM, and 4:00 PM reports.
 */
const startDailyReportScheduler = () => {
  if (process.env.VERCEL || schedulerInterval) return;

  startupTimer = setTimeout(() => {
    checkAndRunDueScheduledReports({ triggeredBy: 'cron_startup_check' }).catch((err) => {
      console.warn('[DailyReportScheduler] Startup check error:', err.message);
    });
  }, 5000);
  if (typeof startupTimer.unref === 'function') {
    startupTimer.unref();
  }

  schedulerInterval = setInterval(() => {
    checkAndRunDueScheduledReports({ triggeredBy: 'cron_scheduler' }).catch((err) => {
      console.warn('[DailyReportScheduler] Scheduled check error:', err.message);
    });
  }, 30000);

  if (typeof schedulerInterval.unref === 'function') {
    schedulerInterval.unref();
  }
};

const stopDailyReportScheduler = () => {
  if (startupTimer) {
    clearTimeout(startupTimer);
    startupTimer = null;
  }
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
};

module.exports = {
  DEFAULT_SLOTS_IST,
  DEFAULT_GRACE_MINUTES,
  DEFAULT_PRIMARY_TO,
  DEFAULT_CC_LIST,
  getIstClockInfo,
  formatIstSlotLabel,
  parseSlotMinutes,
  resolveScheduledRecipients,
  getNextScheduledSlotInfo,
  getSchedulerEnvironmentStatus,
  dispatchScheduledDailyReport,
  checkAndRunDueScheduledReports,
  startDailyReportScheduler,
  stopDailyReportScheduler
};
