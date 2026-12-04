import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileSpreadsheet,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';

const DEFAULT_PRIMARY_TO = 'kksnehapal@gmail.com';
const DEFAULT_CC_LIST = ['sharmakomal01712@gmail.com', 'ag0567688@gmail.com'];
const DEFAULT_SLOTS = ['10:00', '13:00', '16:00'];

const SLOT_DISPLAY_MAP = {
  '10:00': '10:00 AM IST (Morning)',
  '13:00': '01:00 PM IST (Afternoon)',
  '16:00': '04:00 PM IST (Evening)'
};

/**
 * Executive Director Meeting Report & 3x Daily IST Cron Scheduler Manager.
 * Allows instant 1-click email+Excel dispatch (one email TO primary + others in CC)
 * and configuration + live serverless diagnostics of 10 AM / 1 PM / 4 PM IST schedules.
 */
export default function DirectorMeetingReportCard({
  siteSettings,
  setSiteSettings,
  analytics,
  cronStatus,
  actionLoading,
  onSaveSchedule,
  onSendNow,
  onPreviewNow,
  onRunDueCheck
}) {
  const [ccInput, setCcInput] = useState('');

  const schedule = siteSettings?.dailyReportSchedule || {
    enabled: true,
    primaryToEmail: DEFAULT_PRIMARY_TO,
    ccEmails: DEFAULT_CC_LIST,
    scheduleSlotsIst: DEFAULT_SLOTS,
    includeExcel: true,
    includeEventWiseDetails: true,
    includeAllEvents: true
  };

  const ccList = Array.isArray(schedule.ccEmails) && schedule.ccEmails.length > 0
    ? schedule.ccEmails
    : DEFAULT_CC_LIST;

  const updateScheduleField = (patch) => {
    setSiteSettings((prev) => ({
      ...prev,
      dailyReportSchedule: {
        enabled: true,
        primaryToEmail: DEFAULT_PRIMARY_TO,
        ccEmails: DEFAULT_CC_LIST,
        scheduleSlotsIst: DEFAULT_SLOTS,
        includeExcel: true,
        includeEventWiseDetails: true,
        includeAllEvents: true,
        ...(prev?.dailyReportSchedule || {}),
        ...patch
      }
    }));
  };

  const handleAddCc = () => {
    const tokens = String(ccInput || '')
      .split(/[,;\n\s]+/)
      .map((s) => s.trim())
      .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));

    if (tokens.length === 0) {
      toast.error('Please enter a valid CC email address');
      return;
    }

    const existingSet = new Set([
      String(schedule.primaryToEmail || DEFAULT_PRIMARY_TO).trim().toLowerCase(),
      ...ccList.map((e) => e.toLowerCase())
    ]);
    const additions = tokens.filter((t) => !existingSet.has(t.toLowerCase()));
    if (additions.length > 0) {
      updateScheduleField({ ccEmails: [...ccList, ...additions] });
    }
    setCcInput('');
  };

  const handleRemoveCc = (emailToRemove) => {
    updateScheduleField({
      ccEmails: ccList.filter((e) => e.toLowerCase() !== emailToRemove.toLowerCase())
    });
  };

  const handleResetDefaultRecipients = () => {
    updateScheduleField({
      primaryToEmail: DEFAULT_PRIMARY_TO,
      ccEmails: [...DEFAULT_CC_LIST],
      scheduleSlotsIst: [...DEFAULT_SLOTS]
    });
    toast.success('Loaded default Meeting Recipients (10 AM / 1 PM / 4 PM IST)');
  };

  const lastDispatchedLabel = schedule.lastDispatchedAt
    ? new Date(schedule.lastDispatchedAt).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : 'Not run yet';

  const activeEventsCount = Array.isArray(analytics?.eventWise)
    ? analytics.eventWise.filter((ev) => (ev.teamsCount ?? ev.count ?? 0) > 0).length
    : 0;

  const envInfo = cronStatus?.environment || null;
  const isServerless = Boolean(envInfo?.isServerless);
  const cronSecretReady = envInfo ? Boolean(envInfo.cronSecretConfigured) : true;
  const needsWebhookSecretSetup = Boolean(envInfo && isServerless && !cronSecretReady);

  const rawBackendBase = (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/+$/, '');
  const webhookUrl = `${
    !rawBackendBase || /localhost|127\.0\.0\.1/i.test(rawBackendBase)
      ? 'https://crossroads-2026.vercel.app'
      : rawBackendBase
  }/api/cron/daily-registration-report`;

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      toast.success('Cron webhook URL copied');
    } catch {
      toast.error('Copy failed — please copy manually');
    }
  };

  return (
    <div className="bg-gradient-to-br from-slate-900/95 via-indigo-950/55 to-slate-900/95 border border-amber-500/35 rounded-2xl p-5 sm:p-7 shadow-2xl space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles size={12} /> Director Meeting Dossier &amp; 3&times; Daily Cron
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                schedule.enabled === false
                  ? 'bg-red-500/15 text-red-300 border border-red-500/35'
                  : needsWebhookSecretSetup
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                    : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  schedule.enabled === false
                    ? 'bg-red-400'
                    : needsWebhookSecretSetup
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-emerald-400 animate-pulse'
                }`}
              />
              {schedule.enabled === false
                ? 'Auto-Cron PAUSED'
                : needsWebhookSecretSetup
                  ? 'Webhook Setup Needed (CRON_SECRET Missing)'
                  : isServerless
                    ? 'Webhook Ready (10 AM • 1 PM • 4 PM IST)'
                    : 'Auto-Cron ACTIVE (10 AM • 1 PM • 4 PM IST)'}
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-white">
            Automated Meeting Summary &amp; Event-Wise Emailer
          </h3>
          <p className="text-xs sm:text-sm text-gray-300 max-w-3xl leading-relaxed">
            Automatically compiles complete fest &amp; per-event numbers (registrations, teams, students, colleges, HIET vs outside, branch/year breakdown) in our official email template + multi-sheet Excel workbook and sends{' '}
            <strong className="text-amber-300">one single email</strong> keeping all recipients in CC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => updateScheduleField({ enabled: schedule.enabled === false })}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
              schedule.enabled !== false
                ? 'bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border-emerald-600/40'
                : 'bg-slate-800 hover:bg-slate-700 text-gray-300 border-slate-600'
            }`}
          >
            {schedule.enabled !== false ? 'Cron Enabled' : 'Cron Disabled'}
          </button>

          {onRunDueCheck && (
            <button
              type="button"
              onClick={onRunDueCheck}
              disabled={actionLoading}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/35 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              title="Run IST slot due-check now (sends if today's 10 AM / 1 PM / 4 PM slot is pending)"
            >
              <RefreshCw size={14} />
              <span>Run Due Check</span>
            </button>
          )}

          <button
            type="button"
            onClick={onPreviewNow}
            disabled={actionLoading}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/35 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Eye size={15} />
            <span>Preview Meeting Email</span>
          </button>

          <button
            type="button"
            onClick={onSendNow}
            disabled={actionLoading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-white font-bold text-xs sm:text-sm shadow-lg flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            <SendHorizontal size={16} />
            <span>{actionLoading ? 'Generating & Sending...' : 'Send Meeting Report Now'}</span>
          </button>
        </div>
      </div>

      {needsWebhookSecretSetup && (
        <div className="p-4 rounded-xl bg-amber-950/45 border border-amber-500/45 text-xs text-amber-100 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <AlertTriangle size={15} className="shrink-0" />
            <span>Serverless Auto-Cron Setup Required (`CRON_SECRET` not set on backend)</span>
          </div>
          <p className="text-amber-100/90 leading-relaxed">
            This backend is running on <strong>Vercel Serverless</strong> where background timers sleep between HTTP requests. To trigger <strong>10:00 AM, 01:00 PM &amp; 04:00 PM IST</strong> automatically: add <code className="px-1 py-0.5 rounded bg-slate-900 text-amber-300">CRON_SECRET</code> in Vercel Environment Variables and add both <code className="px-1 py-0.5 rounded bg-slate-900 text-amber-300">BACKEND_URL</code> + <code className="px-1 py-0.5 rounded bg-slate-900 text-amber-300">CRON_SECRET</code> in GitHub Actions Secrets (or schedule <code className="px-1 py-0.5 rounded bg-slate-900 text-amber-300">cron-job.org</code> at 10:00, 13:00 &amp; 16:00 IST with header <code className="px-1 py-0.5 rounded bg-slate-900 text-amber-300">Authorization: Bearer &lt;CRON_SECRET&gt;</code>).
          </p>
        </div>
      )}

      {/* Live Meeting Snapshot Numbers */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-950/65 border border-slate-800">
          <div className="text-[11px] font-semibold uppercase text-gray-400">Total Registrations / Teams</div>
          <div className="text-2xl font-extrabold text-white mt-1">{analytics?.totalTeams ?? analytics?.total ?? 0}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-950/65 border border-slate-800">
          <div className="text-[11px] font-semibold uppercase text-gray-400">Total Students</div>
          <div className="text-2xl font-extrabold text-emerald-400 mt-1">
            {analytics?.totalStudents ?? analytics?.totalParticipants ?? 0}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-950/65 border border-slate-800">
          <div className="text-[11px] font-semibold uppercase text-gray-400">Participating Colleges</div>
          <div className="text-2xl font-extrabold text-amber-300 mt-1">{analytics?.totalColleges ?? 0}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-950/65 border border-slate-800">
          <div className="text-[11px] font-semibold uppercase text-gray-400">Active Events / Today</div>
          <div className="text-2xl font-extrabold text-cyan-300 mt-1">
            {activeEventsCount} <span className="text-xs font-semibold text-gray-400">/ +{analytics?.today ?? 0} Today</span>
          </div>
        </div>
      </div>

      {/* Recipients & Schedule Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recipient Routing (1 Email: TO + CC) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/55 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Mail size={16} className="text-indigo-400" />
              <span>Single-Email Routing (TO + CC)</span>
            </h4>
            <button
              type="button"
              onClick={handleResetDefaultRecipients}
              className="text-[11px] text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} /> Reset Defaults
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-gray-400 mb-1">
              Primary Recipient (TO) *
            </label>
            <input
              type="email"
              value={schedule.primaryToEmail || ''}
              onChange={(e) => updateScheduleField({ primaryToEmail: e.target.value })}
              placeholder="kksnehapal@gmail.com"
              className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase text-gray-400 mb-1.5">
              Kept in Carbon Copy (CC) — Same Email
            </label>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {ccList.map((email) => (
                <span
                  key={email}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-950/80 text-indigo-200 border border-indigo-700/60"
                >
                  <span>{email}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCc(email)}
                    className="hover:text-red-400 cursor-pointer"
                    title="Remove CC email"
                  >
                    <X size={13} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={ccInput}
                onChange={(e) => setCcInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCc();
                  }
                }}
                placeholder="Add another CC email..."
                className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddCc}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> Add CC
              </button>
            </div>
          </div>
        </div>

        {/* Daily IST Cron Schedule & Audit */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/55 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <CalendarClock size={16} className="text-emerald-400" />
              <span>Daily 3&times; Auto-Cron Schedule (IST)</span>
            </h4>
            <span className="text-[11px] text-gray-400 font-mono">Asia/Kolkata</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(schedule.scheduleSlotsIst?.length ? schedule.scheduleSlotsIst : DEFAULT_SLOTS).map((slot) => (
              <div
                key={slot}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-950/35 border border-emerald-700/40 text-xs font-semibold text-emerald-200"
              >
                <Clock size={13} className="text-emerald-400 shrink-0" />
                <span>{SLOT_DISPLAY_MAP[slot] || `${slot} IST`}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs text-gray-300">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={schedule.includeExcel !== false}
                onChange={(e) => updateScheduleField({ includeExcel: e.target.checked })}
                className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-indigo-600 cursor-pointer"
              />
              <FileSpreadsheet size={14} className="text-emerald-400 shrink-0" />
              <span>Attach Multi-Sheet Excel (.xlsx with Executive Summary, Event-Wise Matrix &amp; Rosters)</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={schedule.includeEventWiseDetails !== false}
                onChange={(e) => updateScheduleField({ includeEventWiseDetails: e.target.checked })}
                className="w-4 h-4 rounded bg-slate-900 border-slate-700 text-indigo-600 cursor-pointer"
              />
              <span>Include Event-Wise College &amp; Headcount Breakdown inside email body</span>
            </label>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px] text-gray-300 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Last Auto Dispatch:</strong> {lastDispatchedLabel}
              </span>
              {schedule.lastDispatchStatus && (
                <span
                  className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                    schedule.lastDispatchStatus === 'sent'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : schedule.lastDispatchStatus === 'running'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'bg-red-500/20 text-red-300'
                  }`}
                >
                  {schedule.lastDispatchStatus}
                </span>
              )}
            </div>
            {schedule.lastDispatchedSlotLabel && (
              <div className="text-gray-400">
                <strong>Slot:</strong> {schedule.lastDispatchedSlotLabel}
              </div>
            )}
            {schedule.lastDispatchError && (
              <div className="text-red-300 bg-red-950/40 border border-red-700/40 rounded px-2 py-1">
                <strong>Last Error:</strong> {schedule.lastDispatchError}
              </div>
            )}
            {cronStatus?.nextSlot && (
              <div className="text-gray-400">
                <strong>Next Scheduled Slot:</strong> {cronStatus.nextSlot.dayLabel} · {cronStatus.nextSlot.label}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-gray-400">
              <span className="truncate">
                Webhook:{' '}
                <code className="text-indigo-300">{webhookUrl}</code>
              </span>
              <button
                type="button"
                onClick={handleCopyWebhook}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 text-[10px] font-semibold cursor-pointer shrink-0"
              >
                <Copy size={11} /> Copy URL
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onSaveSchedule}
              disabled={actionLoading}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 size={14} />
              <span>Save Auto-Report Schedule</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
