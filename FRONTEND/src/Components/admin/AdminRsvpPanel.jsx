import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Activity,
  AlertTriangle,
  Bell,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X
} from 'lucide-react';
import { COLLEGES, COURSES, YEARS } from '../registration/registrationData.js';
import { resolveCollegeFormState } from '../../utils/studentApi.js';

const STATUS_BADGE = {
  submitted: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  verified: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  awaiting_response: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  verification_pending: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  in_progress: 'bg-blue-500/15 text-blue-300 border-blue-500/35',
  not_initiated: 'bg-slate-700/60 text-slate-300 border-slate-600',
  closed: 'bg-slate-800 text-slate-400 border-slate-700'
};

export default function AdminRsvpPanel({ backendUrl, getAuthHeaders, eventNamesMap = {} }) {
  const [subView, setSubView] = useState('records'); // 'records' | 'campaigns' | 'snapshots' | 'announcements' | 'config'
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);

  const [dashboardStats, setDashboardStats] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [matchedIds, setMatchedIds] = useState([]);
  const [totalMatched, setTotalMatched] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 25;

  // Filters & Sorting
  const [search, setSearch] = useState('');
  const [filterEvent, setFilterEvent] = useState('all');
  const [filterRsvpStatus, setFilterRsvpStatus] = useState('all');
  const [filterRsvpRound, setFilterRsvpRound] = useState('all');
  const [filterRegStatus, setFilterRegStatus] = useState('all');
  const [filterCollegeType, setFilterCollegeType] = useState('all');
  const [filterSpecificCollege, setFilterSpecificCollege] = useState('all');
  const [filterAttendanceStatus, setFilterAttendanceStatus] = useState('all');
  const [filterEligibilityStatus, setFilterEligibilityStatus] = useState('all');
  const [filterEmailStatus, setFilterEmailStatus] = useState('all');
  const [sortBy, setSortBy] = useState('appliedAt');
  const [sortDir, setSortDir] = useState('desc');

  // Bulk Selection (Individual, Page, or All Filtered Across Pages)
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectAllFilteredMode, setSelectAllFilteredMode] = useState(false);

  // Campaign Composer & Preview Modal
  const [campaignRound, setCampaignRound] = useState(1);
  const [campaignMode, setCampaignMode] = useState('send'); // 'send' | 'schedule'
  const [campaignScheduledAt, setCampaignScheduledAt] = useState('2027-01-25T10:00');
  const [campaignDeadline, setCampaignDeadline] = useState('2027-02-02T23:59');
  const [campaignNotes, setCampaignNotes] = useState('');
  const [campaignPreview, setCampaignPreview] = useState(null);
  const [templatePreviewHtml, setTemplatePreviewHtml] = useState('');

  // Subviews Data
  const [campaigns, setCampaigns] = useState([]);
  const [deliveryLogs, setDeliveryLogs] = useState([]);
  const [snapshots, setSnapshots] = useState([]);
  const [snapshotEventId, setSnapshotEventId] = useState(Object.keys(eventNamesMap)[0] || 'project-exhibition');

  // Team Detail / Correction Modal
  const [detailModalData, setDetailModalData] = useState(null);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionEligibility, setCorrectionEligibility] = useState('');
  const [correctionUpdates, setCorrectionUpdates] = useState({});
  const [editingMemberReplacement, setEditingMemberReplacement] = useState(null);

  // Announcements & RSVP Config
  const [announcements, setAnnouncements] = useState([]);
  const [annForm, setAnnForm] = useState({
    title: '',
    message: '',
    priority: 'normal',
    targetType: 'global',
    eventIds: [],
    attachmentUrl: '',
    attachmentLabel: ''
  });
  const [rsvpCfgForm, setRsvpCfgForm] = useState({
    campaignStartIst: '2027-01-25T00:00:00+05:30',
    campaignEndIst: '2027-02-02T23:59:59+05:30',
    submissionDeadlineIst: '2027-02-02T23:59:59+05:30',
    teamModificationDeadlineIst: '2027-01-24T23:59:59+05:30',
    coordinatorAccessCutoffIst: '2027-02-27T23:59:59+05:30',
    round1DateIst: '2027-01-25',
    round2DateIst: '2027-01-29',
    round3DateIst: '2027-02-02'
  });

  const buildFilterObject = useCallback(
    () => ({
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(filterEvent !== 'all' ? { event: filterEvent } : {}),
      ...(filterRsvpStatus !== 'all' ? { rsvpStatus: filterRsvpStatus } : {}),
      ...(filterRsvpRound !== 'all' ? { rsvpRound: filterRsvpRound } : {}),
      ...(filterRegStatus !== 'all' ? { regStatus: filterRegStatus } : {}),
      ...(filterCollegeType !== 'all' ? { collegeType: filterCollegeType } : {}),
      ...(filterSpecificCollege !== 'all' ? { specificCollege: filterSpecificCollege } : {}),
      ...(filterAttendanceStatus !== 'all' ? { attendanceStatus: filterAttendanceStatus } : {}),
      ...(filterEligibilityStatus !== 'all' ? { eligibilityStatus: filterEligibilityStatus } : {}),
      ...(filterEmailStatus !== 'all' ? { emailStatus: filterEmailStatus } : {})
    }),
    [
      search,
      filterEvent,
      filterRsvpStatus,
      filterRsvpRound,
      filterRegStatus,
      filterCollegeType,
      filterSpecificCollege,
      filterAttendanceStatus,
      filterEligibilityStatus,
      filterEmailStatus
    ]
  );

  const loadAllRsvpData = useCallback(async () => {
    const cfg = getAuthHeaders();
    if (!cfg) return;
    setLoading(true);
    try {
      const f = buildFilterObject();
      const params = new URLSearchParams({
        ...f,
        page: String(page),
        limit: String(limit),
        sortBy,
        sortDir
      });

      const [dashRes, listRes, campRes, logsRes, snapRes, annRes] = await Promise.all([
        axios.get(`${backendUrl}/api/admin/rsvp/dashboard`, cfg),
        axios.get(`${backendUrl}/api/admin/rsvp/registrations?${params.toString()}`, cfg),
        axios.get(`${backendUrl}/api/admin/rsvp/campaigns`, cfg),
        axios.get(`${backendUrl}/api/admin/rsvp/email-logs`, cfg),
        axios.get(`${backendUrl}/api/admin/rsvp/attendance-snapshot`, cfg),
        axios.get(`${backendUrl}/api/admin/announcements`, cfg)
      ]);

      setDashboardStats(dashRes.data);
      if (dashRes.data?.deadlines?.rsvpConfig) {
        setRsvpCfgForm((prev) => ({
          ...prev,
          ...dashRes.data.deadlines.rsvpConfig
        }));
      }
      setRegistrations(listRes.data?.registrations || []);
      setMatchedIds(listRes.data?.matchedIds || []);
      setTotalMatched(listRes.data?.totalMatched || 0);
      setTotalPages(listRes.data?.totalPages || 1);
      setCampaigns(campRes.data?.campaigns || []);
      setDeliveryLogs(logsRes.data?.logs || []);
      setSnapshots(snapRes.data?.snapshots || []);
      setAnnouncements(annRes.data?.announcements || []);
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to load RSVP Management data.');
    } finally {
      setLoading(false);
    }
  }, [backendUrl, getAuthHeaders, buildFilterObject, page, sortBy, sortDir]);

  useEffect(() => {
    loadAllRsvpData();
  }, [loadAllRsvpData]);

  const resetFilters = () => {
    setSearch('');
    setFilterEvent('all');
    setFilterRsvpStatus('all');
    setFilterRsvpRound('all');
    setFilterRegStatus('all');
    setFilterCollegeType('all');
    setFilterSpecificCollege('all');
    setFilterAttendanceStatus('all');
    setFilterEligibilityStatus('all');
    setFilterEmailStatus('all');
    setPage(1);
    setSelectedIds([]);
    setSelectAllFilteredMode(false);
  };

  const toggleRowSelection = (id) => {
    setSelectAllFilteredMode(false);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleCurrentPageSelection = () => {
    const pageIds = registrations.map((r) => r._id);
    const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    setSelectAllFilteredMode(false);
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...pageIds])]);
    }
  };

  const handleOpenCampaignPreview = async (overrideIds = null, roundOverride = null) => {
    const cfg = getAuthHeaders();
    if (!cfg) return;
    const round = roundOverride || campaignRound;
    const useFilter = !overrideIds && selectAllFilteredMode;
    const targetIds = overrideIds || selectedIds;
    if (!useFilter && targetIds.length === 0) {
      toast.error('Select at least one team row (or click Select All Filtered) first.');
      return;
    }

    setActionBusy(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/admin/rsvp/campaigns/preview`,
        {
          roundNumber: round,
          registrationIds: targetIds,
          selectAllFiltered: useFilter,
          filter: buildFilterObject(),
          submissionDeadline: `${campaignDeadline}:00+05:30`
        },
        cfg
      );
      setCampaignRound(round);
      setCampaignPreview({ ...res.data, overrideIds });
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to generate campaign preview.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleExecuteCampaign = async () => {
    if (!campaignPreview) return;
    const cfg = getAuthHeaders();
    if (!cfg) return;
    const endpoint =
      campaignMode === 'schedule'
        ? `${backendUrl}/api/admin/rsvp/campaigns/schedule`
        : `${backendUrl}/api/admin/rsvp/campaigns/send`;

    setActionBusy(true);
    try {
      const res = await axios.post(
        endpoint,
        {
          roundNumber: campaignPreview.roundNumber,
          registrationIds: campaignPreview.overrideIds || selectedIds,
          selectAllFiltered: !campaignPreview.overrideIds && selectAllFilteredMode,
          filter: buildFilterObject(),
          scheduledAt: campaignMode === 'schedule' ? `${campaignScheduledAt}:00+05:30` : undefined,
          submissionDeadline: `${campaignDeadline}:00+05:30`,
          notes: campaignNotes
        },
        cfg
      );
      toast.success(res.data?.msg || 'RSVP campaign processed!');
      setCampaignPreview(null);
      setCampaignNotes('');
      await loadAllRsvpData();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'RSVP campaign request rejected.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleOpenTeamDetail = async (id, openCorrection = false) => {
    const cfg = getAuthHeaders();
    if (!cfg) return;
    setActionBusy(true);
    try {
      const res = await axios.get(`${backendUrl}/api/admin/rsvp/registrations/${id}`, cfg);
      setDetailModalData(res.data);
      const responses = res.data?.rsvp?.participantResponses || [];
      const init = {};
      responses.forEach((p) => {
        init[p.participantId] = {
          attendanceStatus: p.attendanceStatus || 'pending',
          memberDetails: null
        };
      });
      setCorrectionUpdates(init);
      setCorrectionEligibility(res.data?.rsvp?.eligibilityStatus || 'eligible');
      setCorrectionReason('');
      setCorrectionOpen(openCorrection);
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to load team RSVP details.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveAdminCorrection = async (e) => {
    e.preventDefault();
    if (!detailModalData?.registration?._id) return;
    const cfg = getAuthHeaders();
    setActionBusy(true);
    try {
      const participantUpdates = Object.entries(correctionUpdates).map(([participantId, val]) => ({
        participantId,
        attendanceStatus: val.attendanceStatus,
        ...(val.memberDetails ? { memberDetails: val.memberDetails } : {})
      }));

      const res = await axios.patch(
        `${backendUrl}/api/admin/rsvp/registrations/${detailModalData.registration._id}/correction`,
        {
          correctionReason,
          eligibilityStatus: correctionEligibility,
          participantUpdates
        },
        cfg
      );
      toast.success(res.data?.msg || 'Administrative correction applied!');
      setDetailModalData(null);
      setCorrectionOpen(false);
      await loadAllRsvpData();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to apply correction.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDownloadBinary = async (path, filename) => {
    const cfg = getAuthHeaders();
    if (!cfg) return;
    setActionBusy(true);
    try {
      const res = await axios.get(`${backendUrl}${path}`, {
        ...cfg,
        responseType: 'blob'
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      let msg = 'Download failed.';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          msg = JSON.parse(text).msg || msg;
        } catch {
          // ignore
        }
      } else {
        msg = err.response?.data?.msg || msg;
      }
      toast.error(msg);
    } finally {
      setActionBusy(false);
    }
  };

  const handleGenerateSnapshot = async () => {
    const cfg = getAuthHeaders();
    if (!cfg) return;
    setActionBusy(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/admin/rsvp/attendance-snapshot`,
        { eventId: snapshotEventId },
        cfg
      );
      toast.success(res.data?.msg || 'Attendance snapshot generated!');
      await loadAllRsvpData();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to generate snapshot.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    const cfg = getAuthHeaders();
    if (!cfg) return;
    setActionBusy(true);
    try {
      const res = await axios.post(`${backendUrl}/api/admin/announcements`, annForm, cfg);
      toast.success(res.data?.msg || 'Announcement published!');
      setAnnForm({
        title: '',
        message: '',
        priority: 'normal',
        targetType: 'global',
        eventIds: [],
        attachmentUrl: '',
        attachmentLabel: ''
      });
      await loadAllRsvpData();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to publish announcement.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveRsvpConfig = async (e) => {
    e.preventDefault();
    const cfg = getAuthHeaders();
    if (!cfg) return;
    setActionBusy(true);
    try {
      const res = await axios.put(
        `${backendUrl}/api/admin/rsvp/settings`,
        { rsvpConfig: rsvpCfgForm },
        cfg
      );
      toast.success(res.data?.msg || 'RSVP window & deadlines saved!');
      await loadAllRsvpData();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Invalid date configuration.');
    } finally {
      setActionBusy(false);
    }
  };

  const ov = dashboardStats?.overview || {};
  const activeSelectedCount = selectAllFilteredMode ? matchedIds.length : selectedIds.length;
  const currentPageAllChecked =
    registrations.length > 0 && registrations.every((r) => selectedIds.includes(r._id));

  return (
    <div className="space-y-6">
      {/* Sub-navigation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'records', label: 'Overview & Teams', icon: Users },
            { id: 'campaigns', label: 'Campaigns & Delivery Logs', icon: Mail },
            { id: 'snapshots', label: 'Attendance Sheets & Snapshots', icon: Camera },
            { id: 'announcements', label: 'Student Announcements', icon: Bell },
            { id: 'config', label: 'RSVP Window & Deadlines', icon: Settings }
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  subView === t.id
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-800/80 text-gray-300 hover:bg-slate-800'
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={loadAllRsvpData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-gray-200 text-xs font-semibold cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Physical Attendance Distinction Notice */}
      <div className="p-3.5 rounded-xl bg-indigo-950/50 border border-indigo-500/30 text-xs text-indigo-200 flex items-start gap-2.5">
        <ShieldCheck size={16} className="text-indigo-400 shrink-0 mt-0.5" />
        <span>
          <strong>Dataset Distinction:</strong> RSVP data confirms pre-event intention to attend (Permitted Email Window: <strong>25 Jan 2027 – 02 Feb 2027 IST</strong>). Physical event-day attendance checkboxes remain blank for manual gate verification.
        </span>
      </div>

      {/* KPI Metrics Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Teams', val: ov.totalRegisteredTeams ?? 0, sub: `${ov.totalRegisteredParticipants ?? 0} participants` },
          { label: 'Campaigns Initiated', val: ov.rsvpCampaignsInitiated ?? 0, sub: `${ov.teamsAwaitingRsvp ?? 0} awaiting` },
          { label: 'RSVP Completed', val: ov.teamsWithCompletedRsvp ?? 0, sub: `${ov.rsvpCompletionPercentage ?? 0}% complete` },
          { label: 'Pending Verification', val: ov.teamsPendingVerification ?? 0, sub: `${ov.teamsVerified ?? 0} verified` },
          { label: 'Confirmed Attending', val: ov.confirmedAttendingParticipants ?? 0, sub: `${ov.participantsNotAttending ?? 0} not attending • ${ov.replacedParticipants ?? 0} replaced` },
          { label: 'Admin Review Flags', val: ov.teamsRequiringAdminReview ?? 0, sub: `Emails: ${ov.emailDeliveryStats?.sent || 0} sent / ${ov.emailDeliveryStats?.failed || 0} err` }
        ].map((kpi, idx) => (
          <div key={idx} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
              {kpi.label}
            </span>
            <span className="text-2xl font-black text-white block mt-0.5">{kpi.val}</span>
            <span className="text-[11px] text-indigo-300 mt-0.5 block">{kpi.sub}</span>
          </div>
        ))}
      </div>

      {/* SUBVIEW 1: OVERVIEW & TEAMS TABLE */}
      {subView === 'records' && (
        <div className="space-y-5">
          {/* Search & 9 Filters */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                <Filter size={14} /> Search &amp; Multi-Criteria Filters ({totalMatched} matched)
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadBinary(
                      `/api/admin/rsvp/export?${new URLSearchParams(buildFilterObject()).toString()}`,
                      `CROSSROADS_2k27_Admin_RSVP_Export_${new Date().toISOString().split('T')[0]}.xlsx`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  <FileSpreadsheet size={14} />
                  <span>Export RSVP Excel (7 Sheets)</span>
                </button>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-gray-300 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Reset Filters</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              <div className="relative lg:col-span-2">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search Team ID, Team Name, Leader, Email, Mobile, College..."
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-white placeholder-gray-400"
                />
              </div>

              <select
                value={filterEvent}
                onChange={(e) => {
                  setFilterEvent(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">All Events</option>
                {Object.entries(eventNamesMap).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>

              <select
                value={filterRsvpStatus}
                onChange={(e) => {
                  setFilterRsvpStatus(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">All RSVP Statuses</option>
                <option value="not_initiated">Not Initiated</option>
                <option value="awaiting_response">Awaiting Response</option>
                <option value="in_progress">In Progress</option>
                <option value="submitted">RSVP Submitted</option>
                <option value="verification_pending">Verification Pending</option>
                <option value="verified">Verification Completed</option>
                <option value="closed">RSVP Closed</option>
              </select>

              <select
                value={filterRsvpRound}
                onChange={(e) => {
                  setFilterRsvpRound(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">All RSVP Rounds</option>
                <option value="0">Round 0 (Not Initiated)</option>
                <option value="1">Round 1</option>
                <option value="2">Round 2</option>
                <option value="3">Round 3</option>
              </select>

              <select
                value={filterRegStatus}
                onChange={(e) => {
                  setFilterRegStatus(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">All Reg Statuses</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="checked-in">Checked In</option>
                <option value="rejected">Rejected</option>
              </select>

              <select
                value={filterCollegeType}
                onChange={(e) => {
                  setFilterCollegeType(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">All College Types</option>
                <option value="hiet">HIET Ghaziabad Only</option>
                <option value="outside">Outside Colleges Only</option>
              </select>

              <select
                value={filterSpecificCollege}
                onChange={(e) => {
                  setFilterSpecificCollege(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">Any Institution</option>
                {COLLEGES.filter((c) => c !== 'OTHER').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={filterAttendanceStatus}
                onChange={(e) => {
                  setFilterAttendanceStatus(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">Any Attendance Mix</option>
                <option value="has_confirmed">Has Confirmed Participants</option>
                <option value="has_not_attending">Has Not Attending</option>
                <option value="has_replacements">Has Replaced Members</option>
                <option value="all_confirmed">100% Squad Confirmed</option>
              </select>

              <select
                value={filterEligibilityStatus}
                onChange={(e) => {
                  setFilterEligibilityStatus(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">All Eligibility States</option>
                <option value="eligible">Eligible</option>
                <option value="requires_admin_review">Requires Admin Review</option>
                <option value="pending_evaluation">Pending Evaluation</option>
                <option value="ineligible">Ineligible</option>
              </select>

              <select
                value={filterEmailStatus}
                onChange={(e) => {
                  setFilterEmailStatus(e.target.value);
                  setPage(1);
                }}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="all">All Email Statuses</option>
                <option value="sent">Sent</option>
                <option value="queued">Queued</option>
                <option value="failed">Failed</option>
                <option value="not_sent">Not Sent Yet</option>
              </select>
            </div>
          </div>

          {/* Bulk Campaign Selection Bar */}
          <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="font-bold text-white flex flex-wrap items-center gap-2">
                <span>
                  Selected Teams: <strong className="text-indigo-400">{activeSelectedCount}</strong>
                </span>
                <span>&bull;</span>
                <span>
                  Recipients (Leaders): <strong className="text-emerald-400">{activeSelectedCount}</strong>
                </span>
                {matchedIds.length > registrations.length && !selectAllFilteredMode && (
                  <button
                    type="button"
                    onClick={() => setSelectAllFilteredMode(true)}
                    className="ml-2 underline text-amber-300 hover:text-amber-200 cursor-pointer font-semibold"
                  >
                    Select all {matchedIds.length} matching filtered teams across all pages
                  </button>
                )}
                {activeSelectedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds([]);
                      setSelectAllFilteredMode(false);
                    }}
                    className="ml-2 underline text-gray-400 hover:text-white cursor-pointer"
                  >
                    Clear Selection
                  </button>
                )}
              </div>
              <p className="text-[11px] text-gray-400">
                Choose teams via checkboxes (or all filtered rows across pagination), preview counts, then Send Immediately (Jan 25 – Feb 2 IST) or Schedule.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleOpenCampaignPreview(null, 1)}
                className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send size={13} />
                <span>Send Round 1</span>
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleOpenCampaignPreview(null, 2)}
                className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send size={13} />
                <span>Send Round 2</span>
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleOpenCampaignPreview(null, 3)}
                className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send size={13} />
                <span>Send Round 3 Final</span>
              </button>
            </div>
          </div>

          {/* 17-Column RSVP Registration Table */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950/90 border-b border-slate-800 text-gray-400 uppercase text-[10px]">
                    <th className="p-3">
                      <input
                        type="checkbox"
                        checked={currentPageAllChecked || selectAllFilteredMode}
                        onChange={toggleCurrentPageSelection}
                        className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                      />
                    </th>
                    <th className="p-3 cursor-pointer" onClick={() => { setSortBy('teamId'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }}>
                      Team ID
                    </th>
                    <th className="p-3 cursor-pointer" onClick={() => { setSortBy('teamName'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }}>
                      Team Name
                    </th>
                    <th className="p-3">Event</th>
                    <th className="p-3">Leader Name</th>
                    <th className="p-3">Leader Email</th>
                    <th className="p-3">Mobile</th>
                    <th className="p-3 text-center">Reg</th>
                    <th className="p-3 text-center cursor-pointer" onClick={() => { setSortBy('confirmedParticipantCount'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }}>
                      Conf
                    </th>
                    <th className="p-3 text-center">No</th>
                    <th className="p-3 text-center">Rep</th>
                    <th className="p-3 text-center">Rnd</th>
                    <th className="p-3">RSVP Status</th>
                    <th className="p-3">Eligibility</th>
                    <th className="p-3">Last Email</th>
                    <th className="p-3 cursor-pointer" onClick={() => { setSortBy('lastResponseAt'); setSortDir((d) => (d === 'asc' ? 'desc' : 'asc')); }}>
                      Last Response
                    </th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {registrations.length === 0 ? (
                    <tr>
                      <td colSpan={17} className="p-8 text-center text-gray-400">
                        No teams match your selected RSVP filters.
                      </td>
                    </tr>
                  ) : (
                    registrations.map((row) => {
                      const isChecked = selectAllFilteredMode || selectedIds.includes(row._id);
                      const badge = STATUS_BADGE[row.rsvpStatus] || STATUS_BADGE.not_initiated;
                      return (
                        <tr key={row._id} className="hover:bg-slate-800/40 transition">
                          <td className="p-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleRowSelection(row._id)}
                              className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                            />
                          </td>
                          <td className="p-3 font-mono font-bold text-indigo-300 whitespace-nowrap">{row.teamId}</td>
                          <td className="p-3 font-semibold text-white max-w-[140px] truncate">{row.teamName}</td>
                          <td className="p-3 text-amber-300 whitespace-nowrap">{row.eventName}</td>
                          <td className="p-3 text-gray-200 whitespace-nowrap">{row.leaderName}</td>
                          <td className="p-3 font-mono text-gray-400 max-w-[160px] truncate">{row.leaderEmail}</td>
                          <td className="p-3 font-mono text-gray-400">{row.leaderMobile}</td>
                          <td className="p-3 text-center font-bold">{row.registeredParticipantCount}</td>
                          <td className="p-3 text-center font-bold text-emerald-400">{row.confirmedParticipantCount}</td>
                          <td className="p-3 text-center font-bold text-red-400">{row.notAttendingCount}</td>
                          <td className="p-3 text-center font-bold text-blue-400">{row.replacementCount}</td>
                          <td className="p-3 text-center font-mono">R{row.currentRound}</td>
                          <td className="p-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge}`}>
                              {row.rsvpStatusLabel}
                            </span>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span
                              className={`text-[11px] font-bold ${
                                row.eligibilityStatus === 'requires_admin_review'
                                  ? 'text-amber-400'
                                  : row.eligibilityStatus === 'eligible'
                                    ? 'text-emerald-400'
                                    : 'text-gray-400'
                              }`}
                            >
                              {row.eligibilityStatus === 'requires_admin_review'
                                ? 'Needs Review'
                                : row.eligibilityStatus === 'eligible'
                                  ? 'Eligible'
                                  : 'Pending'}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-[11px] text-gray-300">{row.lastEmailStatus}</td>
                          <td className="p-3 font-mono text-[11px] text-gray-400 whitespace-nowrap">
                            {row.lastResponseAt ? new Date(row.lastResponseAt).toLocaleDateString('en-IN') : '—'}
                          </td>
                          <td className="p-3 text-right whitespace-nowrap space-x-1">
                            <button
                              type="button"
                              title="View RSVP Response"
                              onClick={() => handleOpenTeamDetail(row._id, false)}
                              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 cursor-pointer"
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              type="button"
                              title="Administrative Correction / Review"
                              onClick={() => handleOpenTeamDetail(row._id, true)}
                              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              title="Send Individual RSVP Email"
                              onClick={() =>
                                handleOpenCampaignPreview([row._id], Math.min(3, (row.currentRound || 0) + 1))
                              }
                              className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 cursor-pointer"
                            >
                              <Mail size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-gray-400">
              <span>
                Page {page} of {totalPages} ({totalMatched} total teams)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded bg-slate-800 text-white disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 rounded bg-slate-800 text-white disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 2: CAMPAIGNS & DELIVERY LOGS */}
      {subView === 'campaigns' && (
        <div className="space-y-5">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Activity size={18} className="text-indigo-400" />
              RSVP Email Campaigns ({campaigns.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-gray-400">
                    <th className="p-2.5">Round</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">Scheduled / Run (IST)</th>
                    <th className="p-2.5">Sent / Queued / Failed / Skipped</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {campaigns.map((c) => (
                    <tr key={c._id}>
                      <td className="p-2.5 font-bold text-indigo-300">Round {c.roundNumber}</td>
                      <td className="p-2.5 font-mono uppercase">{c.campaignStatus}</td>
                      <td className="p-2.5 text-gray-300">
                        {new Date(c.scheduledAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                      </td>
                      <td className="p-2.5 font-mono">
                        <span className="text-emerald-400">{c.sentCount}</span> /{' '}
                        <span className="text-amber-300">{c.queuedCount}</span> /{' '}
                        <span className="text-red-400">{c.failedCount}</span> /{' '}
                        <span className="text-gray-400">{c.skippedCount}</span>
                      </td>
                      <td className="p-2.5 text-right space-x-2">
                        {c.failedCount > 0 && c.campaignStatus !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const cfg = getAuthHeaders();
                              try {
                                const res = await axios.post(
                                  `${backendUrl}/api/admin/rsvp/campaigns/${c._id}/retry`,
                                  {},
                                  cfg
                                );
                                toast.success(res.data?.msg || 'Retried failed deliveries!');
                                loadAllRsvpData();
                              } catch (err) {
                                toast.error(err.response?.data?.msg || 'Retry blocked.');
                              }
                            }}
                            className="px-2.5 py-1 rounded bg-amber-600 text-white font-bold cursor-pointer"
                          >
                            Retry Failed
                          </button>
                        )}
                        {c.campaignStatus === 'scheduled' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const cfg = getAuthHeaders();
                              await axios.patch(`${backendUrl}/api/admin/rsvp/campaigns/${c._id}/cancel`, {}, cfg);
                              toast.success('Campaign cancelled.');
                              loadAllRsvpData();
                            }}
                            className="px-2.5 py-1 rounded bg-red-600 text-white font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-extrabold text-white">Delivery Audit Logs ({deliveryLogs.length})</h3>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-gray-400">
                    <th className="p-2">Team ID</th>
                    <th className="p-2">Recipient</th>
                    <th className="p-2">Round</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Sender / Error</th>
                    <th className="p-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {deliveryLogs.map((l) => (
                    <tr key={l._id}>
                      <td className="p-2 font-mono text-indigo-300">{l.teamId}</td>
                      <td className="p-2 font-mono">{l.recipient}</td>
                      <td className="p-2">R{l.roundNumber}{l.isRetry ? ' (Retry)' : ''}</td>
                      <td className="p-2 font-bold uppercase">{l.deliveryStatus}</td>
                      <td className="p-2 text-gray-400 max-w-xs truncate">{l.failureReason || l.sentVia || '—'}</td>
                      <td className="p-2 text-right">
                        {l.deliveryStatus === 'failed' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const cfg = getAuthHeaders();
                              try {
                                const res = await axios.post(`${backendUrl}/api/admin/rsvp/email-logs/${l._id}/retry`, {}, cfg);
                                toast.success(res.data?.msg || 'Retried delivery.');
                                loadAllRsvpData();
                              } catch (err) {
                                toast.error(err.response?.data?.msg || 'Retry blocked.');
                              }
                            }}
                            className="px-2 py-1 rounded bg-amber-600 text-white font-bold cursor-pointer"
                          >
                            Retry
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 3: ATTENDANCE SHEETS & SNAPSHOTS */}
      {subView === 'snapshots' && (
        <div className="space-y-5">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-extrabold text-white">
              Attendance Sheet Generator &amp; Versioned Final Snapshots
            </h3>

            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[240px]">
                <label className="text-[11px] font-bold uppercase text-gray-400 block mb-1">
                  Target Event
                </label>
                <select
                  value={snapshotEventId}
                  onChange={(e) => setSnapshotEventId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white"
                >
                  {Object.entries(eventNamesMap).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={actionBusy}
                onClick={handleGenerateSnapshot}
                className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera size={15} />
                <span>Freeze Official Attendance Snapshot</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                <div className="font-bold text-indigo-300 text-sm">
                  Option A — Complete Registration Dataset
                </div>
                <p className="text-xs text-gray-400">
                  Includes all active registered participants (excluding rejected records) with blank gate checkboxes.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBinary(
                        `/api/admin/rsvp/attendance-sheet?eventId=${snapshotEventId}&dataset=complete`,
                        `CROSSROADS_2k27_${snapshotEventId}_Complete_Attendance.pdf`
                      )
                    }
                    className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText size={14} /> Complete Attendance PDF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBinary(
                        `/api/admin/rsvp/attendance-excel?eventId=${snapshotEventId}&dataset=complete`,
                        `CROSSROADS_2k27_${snapshotEventId}_Complete_Attendance.xlsx`
                      )
                    }
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet size={14} /> Complete Attendance Excel
                  </button>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-emerald-500/30 space-y-3">
                <div className="font-bold text-emerald-300 text-sm">
                  Option B — RSVP-Confirmed Dataset (Snapshot Linked)
                </div>
                <p className="text-xs text-gray-400">
                  Includes ONLY eligible participants confirmed as attending via submitted RSVP or approved Admin Correction (uses active Snapshot version if frozen).
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBinary(
                        `/api/admin/rsvp/attendance-sheet?eventId=${snapshotEventId}&dataset=rsvp_confirmed`,
                        `CROSSROADS_2k27_${snapshotEventId}_RSVP_Confirmed_Attendance.pdf`
                      )
                    }
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText size={14} /> RSVP-Confirmed PDF
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadBinary(
                        `/api/admin/rsvp/attendance-excel?eventId=${snapshotEventId}&dataset=rsvp_confirmed`,
                        `CROSSROADS_2k27_${snapshotEventId}_RSVP_Confirmed_Attendance.xlsx`
                      )
                    }
                    className="px-3.5 py-2 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 border border-emerald-500/40 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet size={14} /> RSVP-Confirmed Excel
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800">
              <h4 className="text-xs font-bold uppercase text-gray-400 mb-2">Generated Snapshot History</h4>
              <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
                {snapshots.map((s) => (
                  <div
                    key={s._id}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-bold text-white">{eventNamesMap[s.eventId] || s.eventId}</span>{' '}
                      <span className="font-mono text-indigo-300">v{s.snapshotVersion}</span> &bull;{' '}
                      <span>{s.confirmedParticipantCount} Confirmed ({s.confirmedTeamCount} Teams)</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                        s.snapshotStatus === 'active'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-gray-400'
                      }`}
                    >
                      {s.snapshotStatus}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 4: STUDENT ANNOUNCEMENTS PUBLISHER */}
      {subView === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleCreateAnnouncement} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Plus size={17} className="text-indigo-400" /> Publish Student Dashboard Announcement
            </h3>
            <input
              type="text"
              required
              value={annForm.title}
              onChange={(e) => setAnnForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Announcement Title"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
            />
            <textarea
              required
              rows={4}
              value={annForm.message}
              onChange={(e) => setAnnForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Detailed update visible in Student Dashboard..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={annForm.priority}
                onChange={(e) => setAnnForm((p) => ({ ...p, priority: e.target.value }))}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="normal">Priority: Normal</option>
                <option value="important">Priority: Important</option>
                <option value="urgent">Priority: Urgent</option>
              </select>
              <select
                value={annForm.targetType}
                onChange={(e) => setAnnForm((p) => ({ ...p, targetType: e.target.value }))}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
              >
                <option value="global">Target: Global (All Students)</option>
                <option value="event">Target: Specific Event</option>
              </select>
            </div>
            {annForm.targetType === 'event' && (
              <select
                multiple
                value={annForm.eventIds}
                onChange={(e) =>
                  setAnnForm((p) => ({
                    ...p,
                    eventIds: Array.from(e.target.selectedOptions, (o) => o.value)
                  }))
                }
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2 text-white h-28"
              >
                {Object.entries(eventNamesMap).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            )}
            <div className="grid grid-cols-2 gap-3">
              <input
                type="url"
                value={annForm.attachmentUrl}
                onChange={(e) => setAnnForm((p) => ({ ...p, attachmentUrl: e.target.value }))}
                placeholder="Optional External / Rule Link URL"
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
              <input
                type="text"
                value={annForm.attachmentLabel}
                onChange={(e) => setAnnForm((p) => ({ ...p, attachmentLabel: e.target.value }))}
                placeholder="Link Label (e.g. Download Guidelines)"
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
              />
            </div>
            <button
              type="submit"
              disabled={actionBusy}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold uppercase tracking-wider cursor-pointer"
            >
              Publish Announcement
            </button>
          </form>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-base font-extrabold text-white">Published Announcements ({announcements.length})</h3>
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {announcements.map((a) => (
                <div key={a._id} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-bold text-white">{a.title}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await axios.delete(`${backendUrl}/api/admin/announcements/${a._id}`, getAuthHeaders());
                        toast.success('Deleted announcement.');
                        loadAllRsvpData();
                      }}
                      className="text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="text-gray-400">
                    {a.priority.toUpperCase()} &bull; {a.targetType}
                  </div>
                  <p className="text-gray-300">{a.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 5: RSVP WINDOW & DEADLINE SETTINGS */}
      {subView === 'config' && (
        <form onSubmit={handleSaveRsvpConfig} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs max-w-3xl">
          <h3 className="text-base font-extrabold text-white flex items-center gap-2">
            <Calendar size={18} className="text-indigo-400" />
            Configure RSVP Window &amp; Team Modification Deadlines (IST)
          </h3>
          <p className="text-gray-400">
            Permitted RSVP Campaign Bounds: strictly between <strong>25 Jan 2027 00:00 IST</strong> and <strong>02 Feb 2027 23:59:59 IST</strong>. Backend enforces bounds automatically.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ['campaignStartIst', 'Campaign Start Date (ISO IST)'],
              ['campaignEndIst', 'Campaign End Date (ISO IST)'],
              ['submissionDeadlineIst', 'Final Student RSVP Deadline (ISO IST)'],
              ['teamModificationDeadlineIst', 'Team Member Edit/Remove Deadline (ISO IST)'],
              ['coordinatorAccessCutoffIst', 'Coordinator RSVP Portal Cutoff (ISO IST)'],
              ['round1DateIst', 'Default Round 1 Date (YYYY-MM-DD)'],
              ['round2DateIst', 'Default Round 2 Date (YYYY-MM-DD)'],
              ['round3DateIst', 'Default Round 3 Date (YYYY-MM-DD)']
            ].map(([key, label]) => (
              <div key={key}>
                <label className="text-[11px] font-bold text-gray-300 block mb-1">{label}</label>
                <input
                  type="text"
                  value={rsvpCfgForm[key] || ''}
                  onChange={(e) => setRsvpCfgForm((p) => ({ ...p, [key]: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 font-mono text-white"
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            disabled={actionBusy}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold uppercase tracking-wider cursor-pointer"
          >
            Save Deadlines &amp; RSVP Schedule
          </button>
        </form>
      )}

      {/* CAMPAIGN CONFIRMATION & EMAIL TEMPLATE PREVIEW MODAL */}
      {campaignPreview && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs p-4 flex items-center justify-center">
          <div className="w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-extrabold text-white text-sm uppercase tracking-wider">
                RSVP Round {campaignPreview.roundNumber} Campaign Confirmation &amp; Preview
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCampaignPreview(null);
                  setTemplatePreviewHtml('');
                }}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-800">
                  <span className="text-gray-400 block">Selected Teams</span>
                  <span className="text-lg font-black text-white">{campaignPreview.totalSelectedTeams}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-800">
                  <span className="text-gray-400 block">Eligible Recipients</span>
                  <span className="text-lg font-black text-emerald-400">{campaignPreview.totalRecipients}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-800">
                  <span className="text-gray-400 block">Already Completed</span>
                  <span className="text-lg font-black text-indigo-300">{campaignPreview.alreadyCompletedCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-800">
                  <span className="text-gray-400 block">Excluded (Prereq/Rej)</span>
                  <span className="text-lg font-black text-amber-400">{campaignPreview.excludedCount}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1">
                <div><strong>Selected Events:</strong> {(campaignPreview.selectedEvents || []).join(', ') || 'None'}</div>
                <div><strong>Awaiting Response:</strong> {campaignPreview.awaitingResponseCount}</div>
                <div><strong>Estimated Emails to Queue/Send:</strong> {campaignPreview.estimatedEmailCount}</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-300 font-bold block mb-1">Dispatch Mode</label>
                  <select
                    value={campaignMode}
                    onChange={(e) => setCampaignMode(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="send">Send Immediately (Requires active Jan 25 – Feb 2 IST window)</option>
                    <option value="schedule">Schedule Future Campaign (Jan 25 – Feb 2 IST)</option>
                  </select>
                </div>
                <div>
                  <label className="text-gray-300 font-bold block mb-1">Submission Deadline (IST)</label>
                  <input
                    type="datetime-local"
                    value={campaignDeadline}
                    onChange={(e) => setCampaignDeadline(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  />
                </div>
                {campaignMode === 'schedule' && (
                  <div className="sm:col-span-2">
                    <label className="text-gray-300 font-bold block mb-1">Scheduled Send Date &amp; Time (IST)</label>
                    <input
                      type="datetime-local"
                      value={campaignScheduledAt}
                      onChange={(e) => setCampaignScheduledAt(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                )}
              </div>

              {campaignPreview.previewHtml && (
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      setTemplatePreviewHtml((prev) => (prev ? '' : campaignPreview.previewHtml))
                    }
                    className="underline text-indigo-400 font-bold cursor-pointer mb-2"
                  >
                    {templatePreviewHtml ? 'Hide Email Template Preview' : 'Preview Responsive RSVP Email Template'}
                  </button>
                  {templatePreviewHtml && (
                    <iframe
                      title="RSVP Email Template Preview"
                      srcDoc={templatePreviewHtml}
                      className="w-full h-80 bg-white rounded-xl border border-slate-700"
                    />
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setCampaignPreview(null);
                    setTemplatePreviewHtml('');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-gray-300 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={actionBusy || campaignPreview.totalRecipients === 0}
                  onClick={handleExecuteCampaign}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                >
                  {actionBusy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  <span>
                    {campaignMode === 'schedule'
                      ? `Schedule Round ${campaignPreview.roundNumber}`
                      : `Confirm & Send Round ${campaignPreview.roundNumber}`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW RESPONSE & ADMIN CORRECTION MODAL */}
      {detailModalData && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs p-4 flex items-center justify-center">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-extrabold text-white text-sm">
                {detailModalData.registration?.teamId} &bull; {detailModalData.registration?.teamName}
              </h3>
              <button
                type="button"
                onClick={() => setDetailModalData(null)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-indigo-300 font-bold">
                  Status: {detailModalData.rsvp?.displayStatus?.label} &bull; Eligibility:{' '}
                  {detailModalData.rsvp?.eligibilityStatus}
                </span>
                <button
                  type="button"
                  onClick={() => setCorrectionOpen((o) => !o)}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
                >
                  {correctionOpen ? 'View Read-Only' : 'Enable Admin Correction'}
                </button>
              </div>

              {!correctionOpen ? (
                <div className="space-y-2">
                  {(detailModalData.rsvp?.participantResponses || []).map((p) => {
                    const matchedPhoto =
                      p.participantRole === 'leader' || p.participantRole === 'solo'
                        ? detailModalData.registration?.leader?.photo
                        : detailModalData.registration?.members?.find(
                            (m) =>
                              (m.memberId && m.memberId === p.participantId) ||
                              (m._id && m._id === p.participantId) ||
                              (m.email &&
                                m.email.toLowerCase() ===
                                  String(p.currentMemberSnapshot?.email || '').toLowerCase())
                          )?.photo;

                    return (
                      <div key={p.participantId} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex justify-between items-center gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {matchedPhoto ? (
                            <a href={matchedPhoto} target="_blank" rel="noopener noreferrer" className="shrink-0">
                              <img
                                src={matchedPhoto}
                                alt={p.currentMemberSnapshot?.name || 'Participant'}
                                className="w-11 h-11 rounded-lg object-cover border border-indigo-400/50"
                              />
                            </a>
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-slate-800 border border-slate-700 text-gray-400 font-bold flex items-center justify-center shrink-0">
                              {String(p.currentMemberSnapshot?.name || 'P').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{p.currentMemberSnapshot?.name}</div>
                            <div className="text-gray-400 font-mono truncate">
                              {p.currentMemberSnapshot?.email} &bull; {p.participantRole}
                            </div>
                            <div className="text-[11px] text-gray-400 truncate">
                              {p.currentMemberSnapshot?.mobile || '—'}
                              {p.currentMemberSnapshot?.college ? ` · ${p.currentMemberSnapshot.college}` : ''}
                              {p.currentMemberSnapshot?.course ? ` · ${p.currentMemberSnapshot.course}` : ''}
                              {p.currentMemberSnapshot?.year ? ` (${p.currentMemberSnapshot.year})` : ''}
                            </div>
                          </div>
                        </div>
                        <span className="font-bold uppercase text-indigo-300 shrink-0">
                          {p.attendanceStatus} {p.replacementStatus === 'replaced' ? '(Replaced)' : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <form onSubmit={handleSaveAdminCorrection} className="space-y-3">
                  <div>
                    <label className="text-gray-300 font-bold block mb-1">
                      Mandatory Administrative Correction Reason *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={correctionReason}
                      onChange={(e) => setCorrectionReason(e.target.value)}
                      placeholder="Explain reason for post-RSVP adjustment / eligibility override..."
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-gray-300 font-bold block mb-1">Eligibility Resolution</label>
                    <select
                      value={correctionEligibility}
                      onChange={(e) => setCorrectionEligibility(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="eligible">Eligible (Approve for Attendance Sheet)</option>
                      <option value="requires_admin_review">Requires Admin Review</option>
                      <option value="ineligible">Ineligible (Exclude)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    {(detailModalData.rsvp?.participantResponses || []).map((p) => (
                      <div key={p.participantId} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-white">{p.currentMemberSnapshot?.name}</div>
                          <div className="text-gray-400">{p.participantRole}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={correctionUpdates[p.participantId]?.attendanceStatus || 'pending'}
                            onChange={(e) =>
                              setCorrectionUpdates((prev) => ({
                                ...prev,
                                [p.participantId]: {
                                  ...prev[p.participantId],
                                  attendanceStatus: e.target.value
                                }
                              }))
                            }
                            className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-white"
                          >
                            <option value="will_attend">Will Attend</option>
                            <option value="will_not_attend">Will Not Attend</option>
                            <option value="pending">Pending</option>
                          </select>
                          {p.participantRole === 'member' && (
                            <button
                              type="button"
                              onClick={() => {
                                const cState = resolveCollegeFormState(p.currentMemberSnapshot?.college || '');
                                setEditingMemberReplacement({
                                  participantId: p.participantId,
                                  name: p.currentMemberSnapshot?.name || '',
                                  email: p.currentMemberSnapshot?.email || '',
                                  mobile: p.currentMemberSnapshot?.mobile || '',
                                  college: cState.college,
                                  customCollege: cState.customCollege,
                                  course: p.currentMemberSnapshot?.course || '',
                                  year: p.currentMemberSnapshot?.year || ''
                                });
                              }}
                              className="px-2 py-1.5 rounded-lg bg-slate-800 text-indigo-300 border border-slate-700 cursor-pointer"
                            >
                              Edit Details
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {editingMemberReplacement && (
                    <div className="p-3 rounded-xl bg-slate-800/80 border border-indigo-500/40 space-y-2">
                      <div className="font-bold text-indigo-300">Correcting Member Details</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={editingMemberReplacement.name}
                          onChange={(e) => setEditingMemberReplacement((p) => ({ ...p, name: e.target.value }))}
                          placeholder="Full Name"
                          className="bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white"
                        />
                        <input
                          type="email"
                          value={editingMemberReplacement.email}
                          onChange={(e) => setEditingMemberReplacement((p) => ({ ...p, email: e.target.value }))}
                          placeholder="Email"
                          className="bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white"
                        />
                        <input
                          type="tel"
                          maxLength={10}
                          value={editingMemberReplacement.mobile}
                          onChange={(e) => setEditingMemberReplacement((p) => ({ ...p, mobile: e.target.value }))}
                          placeholder="Mobile"
                          className="bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={editingMemberReplacement.college}
                          onChange={(e) => setEditingMemberReplacement((p) => ({ ...p, college: e.target.value }))}
                          className="bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white"
                        >
                          <option value="">Select College</option>
                          {COLLEGES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <select
                          value={editingMemberReplacement.course}
                          onChange={(e) => setEditingMemberReplacement((p) => ({ ...p, course: e.target.value }))}
                          className="bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white"
                        >
                          <option value="">Select Course</option>
                          {COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <select
                          value={editingMemberReplacement.year}
                          onChange={(e) => setEditingMemberReplacement((p) => ({ ...p, year: e.target.value }))}
                          className="bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white"
                        >
                          <option value="">Select Year</option>
                          {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCorrectionUpdates((prev) => ({
                            ...prev,
                            [editingMemberReplacement.participantId]: {
                              ...prev[editingMemberReplacement.participantId],
                              attendanceStatus: 'will_attend',
                              memberDetails: editingMemberReplacement
                            }
                          }));
                          setEditingMemberReplacement(null);
                          toast.success('Member update staged.');
                        }}
                        className="px-3 py-1 rounded bg-indigo-600 text-white font-bold cursor-pointer"
                      >
                        Stage Member Correction
                      </button>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold uppercase cursor-pointer"
                  >
                    Save Correction, Invalidate Snapshot &amp; Notify Leader
                  </button>
                </form>
              )}

              {/* Audit Logs */}
              {(detailModalData.modificationLogs || []).length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-1.5">
                  <div className="font-bold text-gray-300 uppercase">Modification Audit Trail</div>
                  {detailModalData.modificationLogs.map((m) => (
                    <div key={m._id} className="p-2 rounded bg-slate-950/60 text-[11px] text-gray-400">
                      <strong className="text-white">{m.modificationType}</strong> by {m.modifiedBy} &bull; {m.modificationReason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
