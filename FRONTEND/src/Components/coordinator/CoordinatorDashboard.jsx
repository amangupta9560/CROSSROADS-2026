import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Building,
  Calendar,
  Code2,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Globe,
  Home,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  SendHorizontal,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  UserCheck,
  Users,
  Video,
  X
} from 'lucide-react';
import SeoHead from '../common/SeoHead.jsx';
import CoordinatorRsvpPanel from './CoordinatorRsvpPanel.jsx';
import { COORDINATOR_EMAIL_TEMPLATES } from './coordinatorEmailTemplates.js';

const STATUS_BADGE = {
  pending: { label: 'Pending', classes: 'bg-amber-500/15 text-amber-300 border-amber-500/35' },
  verified: { label: 'Verified', classes: 'bg-blue-500/15 text-blue-300 border-blue-500/35' },
  'checked-in': { label: 'Checked In', classes: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
  rejected: { label: 'Rejected', classes: 'bg-red-500/15 text-red-300 border-red-500/35' }
};

export default function CoordinatorDashboard() {
  const navigate = useNavigate();
  const backendUrl = (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/+$/, '');

  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [attendancePdfLoading, setAttendancePdfLoading] = useState(false);

  const [coordinator, setCoordinator] = useState(null);
  const [assignedEvents, setAssignedEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [activeEventMeta, setActiveEventMeta] = useState(null);

  const [noEventAssigned, setNoEventAssigned] = useState(false);
  const [mustChangePasswordGate, setMustChangePasswordGate] = useState(false);

  const [stats, setStats] = useState({
    totalTeams: 0,
    totalParticipants: 0,
    totalColleges: 0,
    statusBreakdown: { pending: 0, verified: 0, checkedIn: 0, rejected: 0 }
  });
  const [filterOptions, setFilterOptions] = useState({ colleges: [], branches: [], years: [] });
  const [registrations, setRegistrations] = useState([]);
  const [totalMatched, setTotalMatched] = useState(0);

  // Scoped Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCollege, setFilterCollege] = useState('all');
  const [filterSpecificCollege, setFilterSpecificCollege] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterTeamType, setFilterTeamType] = useState('all');
  const [filterBranch, setFilterBranch] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Tabs & Modals
  const [activeTab, setActiveTab] = useState('registrations');
  const [selectedTeam, setSelectedTeam] = useState(null);

  // Event-Scoped Email Center
  const [emailLogs, setEmailLogs] = useState([]);
  const [emailLogStats, setEmailLogStats] = useState({ total: 0, sent: 0, queued: 0, failed: 0 });
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [showMessagePreview, setShowMessagePreview] = useState(false);
  const [emailForm, setEmailForm] = useState({
    subject: '',
    headline: '',
    message: '',
    urgency: 'normal',
    regStatus: 'all',
    collegeType: 'all'
  });
  const [emailPreview, setEmailPreview] = useState(null);
  const [emailSending, setEmailSending] = useState(false);

  const getHeaders = useCallback(() => {
    const token = sessionStorage.getItem('coordinatorToken');
    return token ? { headers: { Authorization: `Bearer ${token}` } } : null;
  }, []);

  const handleAuthError = useCallback(
    (err) => {
      const code = err.response?.data?.code;
      const status = err.response?.status;
      if (status === 401) {
        sessionStorage.removeItem('coordinatorToken');
        toast.error('Session expired. Please log in again.');
        navigate('/coordinator/login');
        return true;
      }
      if (status === 403 && code === 'PASSWORD_CHANGE_REQUIRED') {
        setMustChangePasswordGate(true);
        return true;
      }
      if (status === 403 && code === 'NO_EVENT_ASSIGNED') {
        setNoEventAssigned(true);
        return true;
      }
      return false;
    },
    [navigate]
  );

  const buildFilterQueryParams = useCallback(
    (evId) => {
      const params = new URLSearchParams({ eventId: evId });
      if (searchTerm.trim()) params.set('search', searchTerm.trim());
      if (filterCollege !== 'all') params.set('collegeType', filterCollege);
      if (filterSpecificCollege !== 'all') params.set('specificCollege', filterSpecificCollege);
      if (filterStatus !== 'all') params.set('regStatus', filterStatus);
      if (filterTeamType !== 'all') params.set('teamType', filterTeamType);
      if (filterBranch !== 'all') params.set('branch', filterBranch);
      if (filterYear !== 'all') params.set('year', filterYear);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      return params;
    },
    [
      searchTerm,
      filterCollege,
      filterSpecificCollege,
      filterStatus,
      filterTeamType,
      filterBranch,
      filterYear,
      dateFrom,
      dateTo
    ]
  );

  const loadRegistrations = useCallback(
    async (evId) => {
      const cfg = getHeaders();
      if (!cfg || !evId) return;
      try {
        setTableLoading(true);
        const params = buildFilterQueryParams(evId);
        params.set('limit', '200');
        const res = await axios.get(`${backendUrl}/api/coordinator/registrations?${params.toString()}`, cfg);
        setRegistrations(res.data?.registrations || []);
        setTotalMatched(res.data?.totalMatched ?? (res.data?.registrations || []).length);
      } catch (err) {
        if (!handleAuthError(err)) {
          toast.error(err.response?.data?.msg || 'Failed to load registrations');
        }
      } finally {
        setTableLoading(false);
      }
    },
    [backendUrl, buildFilterQueryParams, getHeaders, handleAuthError]
  );

  const loadEmailLogs = useCallback(
    async (evId) => {
      const cfg = getHeaders();
      if (!cfg || !evId) return;
      try {
        const res = await axios.get(
          `${backendUrl}/api/coordinator/email-logs?eventId=${encodeURIComponent(evId)}`,
          cfg
        );
        setEmailLogs(res.data?.logs || []);
        if (res.data?.stats) setEmailLogStats(res.data.stats);
      } catch (err) {
        if (!handleAuthError(err)) {
          toast.error(err.response?.data?.msg || 'Failed to load email logs');
        }
      }
    },
    [backendUrl, getHeaders, handleAuthError]
  );

  const loadEventContext = useCallback(
    async (evId) => {
      const cfg = getHeaders();
      if (!cfg) {
        navigate('/coordinator/login');
        return;
      }
      try {
        setLoading(true);
        setNoEventAssigned(false);

        const meRes = await axios.get(`${backendUrl}/api/coordinator/me`, cfg);
        const meCoord = meRes.data?.coordinator;
        const meEvents = meRes.data?.assignedEvents || [];
        setCoordinator(meCoord);
        setAssignedEvents(meEvents);

        if (meCoord?.mustChangePassword) {
          setMustChangePasswordGate(true);
          return;
        }
        setMustChangePasswordGate(false);

        if (!meCoord?.eventIds || meCoord.eventIds.length === 0) {
          setNoEventAssigned(true);
          return;
        }

        const resolvedEvent =
          evId && meCoord.eventIds.includes(evId) ? evId : meCoord.eventIds[0];
        setSelectedEventId(resolvedEvent);

        const dashRes = await axios.get(
          `${backendUrl}/api/coordinator/dashboard?eventId=${encodeURIComponent(resolvedEvent)}`,
          cfg
        );
        setActiveEventMeta(dashRes.data?.activeEvent || null);
        setStats(
          dashRes.data?.stats || {
            totalTeams: 0,
            totalParticipants: 0,
            totalColleges: 0,
            statusBreakdown: { pending: 0, verified: 0, checkedIn: 0, rejected: 0 }
          }
        );
        setFilterOptions(dashRes.data?.filterOptions || { colleges: [], branches: [], years: [] });

        await Promise.all([loadRegistrations(resolvedEvent), loadEmailLogs(resolvedEvent)]);
      } catch (err) {
        if (!handleAuthError(err)) {
          toast.error(err.response?.data?.msg || 'Failed to load coordinator portal');
        }
      } finally {
        setLoading(false);
      }
    },
    [backendUrl, getHeaders, handleAuthError, loadEmailLogs, loadRegistrations, navigate]
  );

  useEffect(() => {
    const token = sessionStorage.getItem('coordinatorToken');
    if (!token) {
      navigate('/coordinator/login');
      return;
    }
    loadEventContext('');
  }, [loadEventContext, navigate]);

  // Refetch filtered registrations whenever filters change on the active authorized event
  useEffect(() => {
    if (!selectedEventId || noEventAssigned || mustChangePasswordGate) return;
    const timer = setTimeout(() => {
      loadRegistrations(selectedEventId);
    }, 180);
    return () => clearTimeout(timer);
  }, [
    selectedEventId,
    noEventAssigned,
    mustChangePasswordGate,
    searchTerm,
    filterCollege,
    filterSpecificCollege,
    filterStatus,
    filterTeamType,
    filterBranch,
    filterYear,
    dateFrom,
    dateTo,
    loadRegistrations
  ]);

  const handleSwitchEvent = async (nextEvId) => {
    setSelectedEventId(nextEvId);
    setFilterCollege('all');
    setFilterSpecificCollege('all');
    setFilterStatus('all');
    setFilterTeamType('all');
    setFilterBranch('all');
    setFilterYear('all');
    setDateFrom('');
    setDateTo('');
    setSearchTerm('');
    setEmailPreview(null);
    setSelectedTemplateId('');
    await loadEventContext(nextEvId);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setFilterCollege('all');
    setFilterSpecificCollege('all');
    setFilterStatus('all');
    setFilterTeamType('all');
    setFilterBranch('all');
    setFilterYear('all');
    setDateFrom('');
    setDateTo('');
  };

  const downloadScopedFile = async ({ endpointPath, filename, setBusyState, successMessage }) => {
    const cfg = getHeaders();
    if (!cfg || !selectedEventId) return;
    try {
      setBusyState(true);
      const params = buildFilterQueryParams(selectedEventId);
      const res = await axios.get(`${backendUrl}${endpointPath}?${params.toString()}`, {
        ...cfg,
        responseType: 'blob'
      });

      const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      toast.success(successMessage);
    } catch (err) {
      if (err.response?.data instanceof Blob) {
        const txt = await err.response.data.text();
        try {
          toast.error(JSON.parse(txt).msg || 'Download failed');
        } catch {
          toast.error('No records available to export');
        }
      } else {
        toast.error(err.response?.data?.msg || 'Download failed');
      }
    } finally {
      setBusyState(false);
    }
  };

  const handleExportExcel = () => {
    const eventLabel = activeEventMeta?.name || selectedEventId;
    return downloadScopedFile({
      endpointPath: '/api/coordinator/export',
      filename: `CROSSROADS_2k27_${selectedEventId}_${new Date().toISOString().split('T')[0]}.xlsx`,
      setBusyState: setExportLoading,
      successMessage: `Exported ${eventLabel} registrations!`
    });
  };

  const handleDownloadAttendanceSheet = () => {
    const eventLabel = activeEventMeta?.name || selectedEventId;
    return downloadScopedFile({
      endpointPath: '/api/coordinator/attendance-sheet',
      filename: `CROSSROADS_2k27_${selectedEventId}_Attendance_Sheet_${new Date().toISOString().split('T')[0]}.pdf`,
      setBusyState: setAttendancePdfLoading,
      successMessage: `Downloaded ${eventLabel} Attendance Sheet (Portrait PDF)!`
    });
  };

  const handlePreviewEmail = async () => {
    const cfg = getHeaders();
    if (!cfg || !selectedEventId) return;
    try {
      setEmailSending(true);
      const res = await axios.post(
        `${backendUrl}/api/coordinator/email/preview`,
        {
          eventId: selectedEventId,
          filter: {
            regStatus: emailForm.regStatus,
            collegeType: emailForm.collegeType
          }
        },
        cfg
      );
      setEmailPreview(res.data);
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to preview recipients');
    } finally {
      setEmailSending(false);
    }
  };

  const handleSendEventEmail = async (e) => {
    e.preventDefault();
    const cfg = getHeaders();
    if (!cfg || !selectedEventId) return;
    if (!emailForm.subject.trim() || !emailForm.message.trim()) {
      toast.error('Subject and message are required');
      return;
    }

    try {
      setEmailSending(true);
      const res = await axios.post(
        `${backendUrl}/api/coordinator/email/send`,
        {
          eventId: selectedEventId,
          subject: emailForm.subject.trim(),
          headline: emailForm.headline.trim(),
          message: emailForm.message.trim(),
          urgency: emailForm.urgency,
          filter: {
            regStatus: emailForm.regStatus,
            collegeType: emailForm.collegeType
          }
        },
        cfg
      );
      toast.success(res.data?.msg || 'Event update email dispatched');
      setEmailForm({
        subject: '',
        headline: '',
        message: '',
        urgency: 'normal',
        regStatus: 'all',
        collegeType: 'all'
      });
      setSelectedTemplateId('');
      setShowMessagePreview(false);
      setEmailPreview(null);
      loadEmailLogs(selectedEventId);
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to send email');
    } finally {
      setEmailSending(false);
    }
  };

  const applyEmailTemplate = (templateId) => {
    if (!templateId) {
      setSelectedTemplateId('');
      return;
    }
    const tpl = COORDINATOR_EMAIL_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const built = tpl.build({
      eventName: activeEventMeta?.name || selectedEventId,
      timing: activeEventMeta?.timing,
      venue: activeEventMeta?.venue,
      coordinatorName: coordinator?.name
    });
    setSelectedTemplateId(tpl.id);
    setEmailForm((prev) => ({
      ...prev,
      subject: built.subject,
      headline: built.headline,
      message: built.message,
      urgency: tpl.urgency || 'normal',
      regStatus: tpl.suggestedRegStatus || prev.regStatus || 'all'
    }));
    toast.success(`Loaded "${tpl.label}" template — customize freely or send directly.`);
  };

  const handleClearEmailComposer = () => {
    setSelectedTemplateId('');
    setEmailForm((prev) => ({
      ...prev,
      subject: '',
      headline: '',
      message: '',
      urgency: 'normal'
    }));
  };

  const handleLogout = () => {
    sessionStorage.removeItem('coordinatorToken');
    navigate('/coordinator/login');
  };

  const hasActiveFilters = useMemo(
    () =>
      Boolean(
        searchTerm ||
          filterCollege !== 'all' ||
          filterSpecificCollege !== 'all' ||
          filterStatus !== 'all' ||
          filterTeamType !== 'all' ||
          filterBranch !== 'all' ||
          filterYear !== 'all' ||
          dateFrom ||
          dateTo
      ),
    [
      searchTerm,
      filterCollege,
      filterSpecificCollege,
      filterStatus,
      filterTeamType,
      filterBranch,
      filterYear,
      dateFrom,
      dateTo
    ]
  );

  if (loading && !coordinator) {
    return (
      <main className="min-h-screen bg-[#060D09] text-gray-200 flex flex-col items-center justify-center p-6">
        <Loader2 className="animate-spin text-amber-400 mb-3" size={32} />
        <p className="text-sm text-gray-400">Loading Event Coordinator Portal...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#060D09] via-[#0A1610] to-[#08100C] text-gray-100 pt-6 pb-20 px-3 sm:px-6 lg:px-8">
      <SeoHead
        title="Coordinator Dashboard | CROSSROADS 2k27"
        description="Read-only event-scoped dashboard for CROSSROADS 2k27 Annual Fest coordinators."
        path="/coordinator/dashboard"
        robots="noindex, nofollow"
      />

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar */}
        <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-emerald-500/20">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck size={13} />
                <span>Coordinator · Read-Only</span>
              </span>
              {coordinator?.name && (
                <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs text-gray-300">
                  {coordinator.name} ({coordinator.email})
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300 bg-clip-text text-transparent mt-2">
              CROSSROADS 2k27 Event Coordinator Portal
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-300 transition"
            >
              <Home size={14} />
              <span>Home</span>
            </Link>
            {!noEventAssigned && !mustChangePasswordGate && (
              <button
                type="button"
                onClick={() => loadEventContext(selectedEventId)}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-gray-300 transition cursor-pointer"
                title="Refresh"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/50 border border-red-800/40 text-xs font-semibold text-red-300 transition cursor-pointer"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Mandatory Password Gate */}
        {mustChangePasswordGate && (
          <div className="max-w-lg mx-auto bg-slate-900/80 border border-amber-500/40 rounded-2xl p-6 sm:p-8 space-y-3 text-center">
            <div className="flex items-center justify-center gap-2 text-amber-300 font-bold text-lg">
              <Lock size={20} />
              <span>Account Password Managed by Admin</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-300">
              Your coordinator portal access is managed by the Fest Admin. Please contact the organizing team if your access needs to be updated.
            </p>
          </div>
        )}

        {/* No Assigned Events State */}
        {!mustChangePasswordGate && noEventAssigned && (
          <div className="max-w-xl mx-auto bg-slate-900/80 border border-red-500/35 rounded-2xl p-8 text-center space-y-3">
            <ShieldAlert size={40} className="text-red-400 mx-auto" />
            <h2 className="text-xl font-bold text-white">Access Denied — No Event Assigned</h2>
            <p className="text-sm text-gray-400">
              Your coordinator account currently has no events assigned in the database. Please ask the Fest Admin to assign you to an event.
            </p>
          </div>
        )}

        {/* Authorized Event Portal */}
        {!mustChangePasswordGate && !noEventAssigned && activeEventMeta && (
          <>
            {/* Multi-Event Switcher (only shown if assigned multiple events) */}
            {assignedEvents.length > 1 && (
              <div className="bg-slate-900/70 border border-emerald-500/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Switch Assigned Event ({assignedEvents.length} Assigned)
                </div>
                <div className="flex flex-wrap gap-2">
                  {assignedEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => handleSwitchEvent(ev.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        selectedEventId === ev.id
                          ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                          : 'bg-slate-800 hover:bg-slate-700 text-gray-200 border-slate-700'
                      }`}
                    >
                      {ev.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Event Details Card */}
            <section className="bg-gradient-to-r from-[#0F2117] via-[#0B1710] to-slate-900 border border-amber-500/30 rounded-2xl p-5 sm:p-6 shadow-xl">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold uppercase">
                      {activeEventMeta.category || 'Fest Event'}
                    </span>
                    {activeEventMeta.teamSizeRule && (
                      <span className="px-2.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/35 text-indigo-300 text-[11px] font-semibold">
                        {activeEventMeta.teamSizeRule}
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded text-[11px] font-bold border ${
                        activeEventMeta.registrationOpen
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                          : 'bg-red-500/15 text-red-300 border-red-500/35'
                      }`}
                    >
                      {activeEventMeta.registrationOpen ? 'Registrations Open' : 'Registrations Closed'}
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                    <Trophy size={20} className="text-amber-400 shrink-0" />
                    <span>{activeEventMeta.name}</span>
                  </h2>
                  {activeEventMeta.description && (
                    <p className="text-xs sm:text-sm text-gray-300 max-w-3xl">
                      {activeEventMeta.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-1.5 text-xs text-gray-300 bg-black/25 border border-white/10 rounded-xl p-3.5 shrink-0">
                  {activeEventMeta.timing && (
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-amber-400 shrink-0" />
                      <span>{activeEventMeta.timing}</span>
                    </div>
                  )}
                  {activeEventMeta.venue && (
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="text-emerald-400 shrink-0" />
                      <span>{activeEventMeta.venue}</span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* KPI Strip */}
            <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <div className="text-[11px] font-bold uppercase text-indigo-400">Total Teams</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1">{stats.totalTeams}</div>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <div className="text-[11px] font-bold uppercase text-emerald-400">Total Participants</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1">{stats.totalParticipants}</div>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <div className="text-[11px] font-bold uppercase text-cyan-400">Colleges</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1">{stats.totalColleges}</div>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <div className="text-[11px] font-bold uppercase text-amber-400">Verified / Pending</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                  {stats.statusBreakdown?.verified || 0} <span className="text-sm text-gray-400 font-normal">/ {stats.statusBreakdown?.pending || 0}</span>
                </div>
              </div>
              <div className="col-span-2 lg:col-span-1 bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                <div className="text-[11px] font-bold uppercase text-emerald-300">Checked In</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                  {stats.statusBreakdown?.checkedIn || 0}
                </div>
              </div>
            </section>

            {/* Portal Section Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('registrations')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    activeTab === 'registrations'
                      ? 'bg-emerald-600 text-white shadow-lg'
                      : 'bg-slate-900 text-gray-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <Users size={16} />
                  <span>Registrations ({stats.totalTeams})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('email');
                    loadEmailLogs(selectedEventId);
                  }}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    activeTab === 'email'
                      ? 'bg-emerald-600 text-white shadow-lg'
                      : 'bg-slate-900 text-gray-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <Mail size={16} />
                  <span>Event Email & Logs ({emailLogStats.total})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('rsvp')}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    activeTab === 'rsvp'
                      ? 'bg-emerald-600 text-white shadow-lg'
                      : 'bg-slate-900 text-gray-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <UserCheck size={16} />
                  <span>RSVP &amp; Confirmed Attendance</span>
                </button>
              </div>

              {activeTab === 'registrations' && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={attendancePdfLoading || totalMatched === 0}
                    onClick={handleDownloadAttendanceSheet}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow transition cursor-pointer disabled:opacity-50"
                  >
                    {attendancePdfLoading ? <Loader2 size={15} className="animate-spin" /> : <FileText size={15} />}
                    <span>Download Attendance Sheet ({totalMatched})</span>
                  </button>
                  <button
                    type="button"
                    disabled={exportLoading || totalMatched === 0}
                    onClick={handleExportExcel}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm shadow transition cursor-pointer disabled:opacity-50"
                  >
                    {exportLoading ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                    <span>Export Filtered Excel ({totalMatched})</span>
                  </button>
                </div>
              )}
            </div>

            {/* TAB 1: EVENT-SCOPED REGISTRATIONS */}
            {activeTab === 'registrations' && (
              <div className="space-y-4">
                {/* Search & Scoped Filters */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search size={16} className="absolute left-3.5 top-3 text-gray-400" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search by Team ID, Team Name, Leader/Member Name, Email, Phone, or College..."
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-800/85 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-amber-300 cursor-pointer shrink-0"
                      >
                        <X size={14} />
                        <span>Reset Filters</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
                    <select
                      value={filterCollege}
                      onChange={(e) => setFilterCollege(e.target.value)}
                      className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white cursor-pointer"
                    >
                      <option value="all">College: All</option>
                      <option value="hiet">HIET Only</option>
                      <option value="outside">Outside HIET</option>
                    </select>

                    <select
                      value={filterSpecificCollege}
                      onChange={(e) => setFilterSpecificCollege(e.target.value)}
                      className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white cursor-pointer"
                    >
                      <option value="all">Institution: All ({filterOptions.colleges.length})</option>
                      {filterOptions.colleges.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>

                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white cursor-pointer"
                    >
                      <option value="all">Status: All</option>
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="checked-in">Checked In</option>
                      <option value="rejected">Rejected</option>
                    </select>

                    <select
                      value={filterTeamType}
                      onChange={(e) => setFilterTeamType(e.target.value)}
                      className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white cursor-pointer"
                    >
                      <option value="all">Format: All</option>
                      <option value="solo">Solo Only</option>
                      <option value="group">Team / Squad</option>
                    </select>

                    <select
                      value={filterBranch}
                      onChange={(e) => setFilterBranch(e.target.value)}
                      className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white cursor-pointer"
                    >
                      <option value="all">Branch: All</option>
                      {filterOptions.branches.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>

                    <select
                      value={filterYear}
                      onChange={(e) => setFilterYear(e.target.value)}
                      className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white cursor-pointer"
                    >
                      <option value="all">Year: All</option>
                      {filterOptions.years.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5 col-span-2 sm:col-span-1">
                      <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        title="Registered From Date"
                        className="w-full px-2 py-2 bg-slate-800 border border-slate-700 rounded-xl text-[11px] text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Desktop Table + Mobile Cards */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                  <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between text-xs text-gray-400">
                    <span className="flex items-center gap-1.5">
                      <Filter size={13} className="text-emerald-400" />
                      <span>Showing {registrations.length} of {totalMatched} matching registrations in <strong className="text-white">{activeEventMeta.name}</strong></span>
                    </span>
                    <span className="text-[11px] text-emerald-300/80 font-mono">READ-ONLY VIEW</span>
                  </div>

                  {tableLoading ? (
                    <div className="py-12 text-center text-sm text-gray-400 flex items-center justify-center gap-2">
                      <Loader2 size={18} className="animate-spin text-amber-400" />
                      <span>Fetching registrations...</span>
                    </div>
                  ) : registrations.length === 0 ? (
                    <div className="py-14 text-center text-sm text-gray-400">
                      No registrations found for {activeEventMeta.name} matching your current filters.
                    </div>
                  ) : (
                    <>
                      {/* Desktop Table */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                              <th className="py-3.5 px-4">Team ID</th>
                              <th className="py-3.5 px-4">Team &amp; Size</th>
                              <th className="py-3.5 px-4">Leader</th>
                              <th className="py-3.5 px-4">College / Dept</th>
                              <th className="py-3.5 px-4">Status</th>
                              <th className="py-3.5 px-4 text-right">Details</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80 text-sm">
                            {registrations.map((team) => {
                              const st = STATUS_BADGE[team.status || 'pending'] || STATUS_BADGE.pending;
                              return (
                                <tr key={team._id} className="hover:bg-slate-800/35 transition">
                                  <td className="py-3.5 px-4 font-mono text-xs font-bold text-amber-300 whitespace-nowrap">
                                    {team.teamId}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="font-bold text-white">{team.teamName}</div>
                                    <div className="text-xs text-gray-400">{team.teamSize} member(s)</div>
                                    {team.event === 'project-exhibition' && (
                                      team.projectDetails?.title ? (
                                        <div
                                          className="text-[11px] text-cyan-300/90 mt-0.5 truncate max-w-[210px]"
                                          title={`${team.projectDetails.title} (${team.projectDetails.domain || 'Domain'})`}
                                        >
                                          Project: {team.projectDetails.title}
                                        </div>
                                      ) : (
                                        <div className="text-[11px] text-amber-300/80 mt-0.5">
                                          Project details pending
                                        </div>
                                      )
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="font-medium text-gray-200">{team.leader?.name}</div>
                                    <div className="text-xs text-gray-400">{team.leader?.email}</div>
                                    <div className="text-xs text-emerald-300/90 font-mono">{team.leader?.mobile}</div>
                                  </td>
                                  <td className="py-3.5 px-4 max-w-xs">
                                    <div className="text-xs text-gray-200 truncate" title={team.college}>{team.college}</div>
                                    <div className="text-[11px] text-gray-400">{team.branch} · {team.year}</div>
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.classes}`}>
                                      {st.label}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-4 text-right">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedTeam(team)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600/20 border border-slate-700 hover:border-emerald-500/40 text-xs font-semibold text-emerald-300 transition cursor-pointer"
                                    >
                                      <Eye size={13} />
                                      <span>View</span>
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Cards */}
                      <div className="md:hidden divide-y divide-slate-800">
                        {registrations.map((team) => {
                          const st = STATUS_BADGE[team.status || 'pending'] || STATUS_BADGE.pending;
                          return (
                            <div key={team._id} className="p-4 space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-mono text-xs font-bold text-amber-300">{team.teamId}</span>
                                  <h3 className="font-bold text-white text-base">{team.teamName}</h3>
                                </div>
                                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.classes}`}>
                                  {st.label}
                                </span>
                              </div>
                              <div className="text-xs text-gray-300 space-y-0.5">
                                <div>Leader: <strong>{team.leader?.name}</strong> ({team.teamSize} members)</div>
                                <div className="text-gray-400 break-all">{team.leader?.email} · {team.leader?.mobile}</div>
                                <div className="text-gray-400">{team.college}</div>
                                {team.event === 'project-exhibition' && (
                                  <div className={team.projectDetails?.title ? 'text-cyan-300' : 'text-amber-300'}>
                                    {team.projectDetails?.title
                                      ? `Project: ${team.projectDetails.title} (${team.projectDetails.domain || 'Domain'})`
                                      : 'Project details pending'}
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedTeam(team)}
                                className="w-full py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-emerald-300 flex items-center justify-center gap-1.5"
                              >
                                <Eye size={13} />
                                <span>View Squad Details</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: EVENT-SCOPED EMAIL & LOGS */}
            {activeTab === 'rsvp' && (
              <CoordinatorRsvpPanel
                backendUrl={backendUrl}
                getHeaders={getHeaders}
                selectedEventId={selectedEventId}
                eventName={activeEventMeta.name}
                onAuthError={handleAuthError}
              />
            )}

            {activeTab === 'email' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Send Event Update Notice */}
                <form
                  onSubmit={handleSendEventEmail}
                  className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <SendHorizontal size={18} className="text-amber-400 shrink-0" />
                        <span>Send Notice to {activeEventMeta.name}</span>
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Recipients are strictly resolved server-side to participants registered in this event only (Leader TO, Members CC).
                      </p>
                    </div>
                    {(emailForm.subject || emailForm.headline || emailForm.message) && (
                      <button
                        type="button"
                        onClick={handleClearEmailComposer}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-gray-300 cursor-pointer"
                        title="Clear composer fields"
                      >
                        <RotateCcw size={12} />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>

                  {/* Predefined Editable Email Templates Selector */}
                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                        <Sparkles size={13} className="text-amber-400" />
                        <span>Predefined Editable Email Templates</span>
                      </label>
                      {selectedTemplateId && (
                        <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                          Editable below &bull; Ready to customize or send
                        </span>
                      )}
                    </div>

                    <select
                      aria-label="Choose Predefined Email Template"
                      value={selectedTemplateId}
                      onChange={(e) => applyEmailTemplate(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs font-semibold text-white cursor-pointer"
                    >
                      <option value="">-- Select a Predefined Template to Load Editable Content --</option>
                      {COORDINATOR_EMAIL_TEMPLATES.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.label} ({tpl.badge})
                        </option>
                      ))}
                    </select>

                    <div className="flex flex-wrap gap-1.5">
                      {COORDINATOR_EMAIL_TEMPLATES.map((tpl) => {
                        const isPicked = selectedTemplateId === tpl.id;
                        return (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => applyEmailTemplate(tpl.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                              isPicked
                                ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200 shadow-sm'
                                : 'bg-slate-800/80 border-slate-700 text-gray-300 hover:bg-slate-700/80 hover:text-white'
                            }`}
                          >
                            {tpl.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">Status Filter</label>
                      <select
                        value={emailForm.regStatus}
                        onChange={(e) => setEmailForm({ ...emailForm, regStatus: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white"
                      >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending Only</option>
                        <option value="verified">Verified Only</option>
                        <option value="checked-in">Checked In Only</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">College Filter</label>
                      <select
                        value={emailForm.collegeType}
                        onChange={(e) => setEmailForm({ ...emailForm, collegeType: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white"
                      >
                        <option value="all">All Colleges</option>
                        <option value="hiet">HIET Only</option>
                        <option value="outside">Outside Colleges</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">Urgency</label>
                      <select
                        value={emailForm.urgency}
                        onChange={(e) => setEmailForm({ ...emailForm, urgency: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white"
                      >
                        <option value="normal">Normal</option>
                        <option value="important">Important</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">
                      Email Subject (Editable) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={emailForm.subject}
                      onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                      placeholder={`Subject (e.g. [${activeEventMeta.name}] Reporting Venue & Rules Update)`}
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">
                      Email Headline Banner (Optional &bull; Editable)
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={emailForm.headline}
                      onChange={(e) => setEmailForm({ ...emailForm, headline: e.target.value })}
                      placeholder="Headline banner displayed inside email body"
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-gray-400 uppercase">
                        Email Body Content (Editable) *
                      </label>
                      <span className="text-[10px] font-mono text-gray-400">
                        {emailForm.message.length}/4000
                      </span>
                    </div>
                    <textarea
                      required
                      rows={8}
                      maxLength={4000}
                      value={emailForm.message}
                      onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })}
                      placeholder="Select a template above or write custom event instructions, reporting time, or venue guidance..."
                      className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 leading-relaxed"
                    />
                  </div>

                  {emailForm.message.trim() && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => setShowMessagePreview((p) => !p)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
                      >
                        <Eye size={13} />
                        <span>{showMessagePreview ? 'Hide Email Card Preview' : 'Preview Email Content Card'}</span>
                      </button>

                      {showMessagePreview && (
                        <div className="p-4 rounded-xl bg-white text-slate-900 border border-amber-400/50 space-y-2 text-xs shadow-inner">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#223668] border-b border-slate-200 pb-1.5">
                            CROSSROADS 2k27 &bull; {activeEventMeta.name} Notice Preview
                          </div>
                          {emailForm.headline && (
                            <div className="font-extrabold text-sm text-[#223668]">
                              {emailForm.headline}
                            </div>
                          )}
                          <div className="whitespace-pre-wrap leading-relaxed text-slate-700">
                            {emailForm.message}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {emailPreview && (
                    <div className="p-3.5 rounded-xl bg-emerald-950/35 border border-emerald-500/35 text-xs text-emerald-200 space-y-1">
                      <div>
                        Matched <strong>{emailPreview.totalMatchedTeams}</strong> team(s) ·{' '}
                        <strong>{emailPreview.totalRecipients}</strong> participant(s) in{' '}
                        <strong>{emailPreview.eventName}</strong>
                      </div>
                      {emailPreview.sampleRecipients?.length > 0 && (
                        <div className="text-[11px] text-gray-300">
                          Sample: {emailPreview.sampleRecipients.map((s) => `${s.teamName} (${s.teamId})`).join(', ')}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={emailSending}
                      onClick={handlePreviewEmail}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-gray-200 cursor-pointer disabled:opacity-50"
                    >
                      Preview Recipient Count
                    </button>
                    <button
                      type="submit"
                      disabled={emailSending}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                    >
                      {emailSending ? 'Dispatching...' : `Send to ${activeEventMeta.name} Teams`}
                    </button>
                  </div>
                </form>

                {/* Scoped Event Email Logs */}
                <div className="lg:col-span-6 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Activity size={18} className="text-emerald-400" />
                      <span>{activeEventMeta.name} Email Logs</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => loadEmailLogs(selectedEventId)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-gray-300 cursor-pointer"
                    >
                      <RefreshCw size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-800/70">
                      <div className="text-emerald-400 font-bold">{emailLogStats.sent || 0}</div>
                      <div className="text-gray-400">Sent</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-800/70">
                      <div className="text-cyan-400 font-bold">{emailLogStats.queued || 0}</div>
                      <div className="text-gray-400">Queued</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-800/70">
                      <div className="text-red-400 font-bold">{emailLogStats.failed || 0}</div>
                      <div className="text-gray-400">Failed</div>
                    </div>
                  </div>

                  {emailLogs.length === 0 ? (
                    <div className="py-10 text-center text-xs text-gray-400">
                      No emails logged yet for {activeEventMeta.name}.
                    </div>
                  ) : (
                    <div className="max-h-96 overflow-y-auto space-y-2.5 pr-1">
                      {emailLogs.map((log) => (
                        <div key={log._id} className="p-3 rounded-xl bg-slate-800/50 border border-slate-700/70 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-amber-300 font-bold">{log.teamId || log.category}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                log.status === 'sent'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : log.status === 'failed'
                                    ? 'bg-red-500/15 text-red-300'
                                    : 'bg-cyan-500/15 text-cyan-300'
                              }`}
                            >
                              {log.status}
                            </span>
                          </div>
                          <div className="font-semibold text-white truncate">{log.subject}</div>
                          <div className="text-gray-400 truncate">To: {(log.to || []).join(', ')}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* Read-Only Squad Detail Modal */}
        <AnimatePresence>
          {selectedTeam && (
            <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <Motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="bg-slate-900 border border-slate-700 rounded-3xl max-w-xl w-full p-6 sm:p-7 max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded">
                        {selectedTeam.teamId}
                      </span>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${(STATUS_BADGE[selectedTeam.status || 'pending'] || STATUS_BADGE.pending).classes}`}>
                        {(STATUS_BADGE[selectedTeam.status || 'pending'] || STATUS_BADGE.pending).label}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white">{selectedTeam.teamName}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedTeam(null)}
                    className="p-1.5 rounded-full hover:bg-slate-800 text-gray-400 hover:text-white cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="bg-slate-800/50 rounded-2xl p-4 space-y-2 text-sm">
                  <div className="text-xs font-bold uppercase text-amber-400 flex items-center gap-1.5">
                    <User size={14} />
                    <span>Team Leader</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {selectedTeam.leader?.photo && (
                      <a href={selectedTeam.leader.photo} target="_blank" rel="noopener noreferrer" className="shrink-0" title="View leader photo">
                        <img
                          src={selectedTeam.leader.photo}
                          alt={selectedTeam.leader?.name || 'Leader'}
                          className="w-12 h-12 rounded-xl object-cover border border-amber-400/50"
                        />
                      </a>
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-white">{selectedTeam.leader?.name}</div>
                      <div className="text-xs text-gray-300 truncate">{selectedTeam.leader?.email}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-mono">
                      <Phone size={12} /> {selectedTeam.leader?.mobile}
                    </span>
                    {selectedTeam.leader?.whatsapp && (
                      <a
                        href={`https://wa.me/91${selectedTeam.leader.whatsapp.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                      >
                        <MessageCircle size={12} /> WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                <div className="bg-slate-800/50 rounded-2xl p-4 space-y-1.5 text-sm">
                  <div className="text-xs font-bold uppercase text-indigo-400 flex items-center gap-1.5">
                    <Building size={14} />
                    <span>Institution &amp; Academic Details</span>
                  </div>
                  <div className="font-medium text-white">{selectedTeam.college}</div>
                  <div className="text-xs text-gray-400">
                    {selectedTeam.branch} · {selectedTeam.year} · Registered {new Date(selectedTeam.appliedAt).toLocaleString('en-IN')}
                  </div>
                </div>

                {selectedTeam.event === 'project-exhibition' && (
                  <div className="bg-slate-800/50 rounded-2xl p-4 border border-cyan-500/25 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="text-xs font-bold uppercase text-cyan-400 flex items-center gap-1.5">
                        <Code2 size={14} />
                        <span>Project Exhibition Details</span>
                      </div>
                      {selectedTeam.projectDetails?.domain && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 inline-flex items-center gap-1">
                          <Cpu size={11} /> {selectedTeam.projectDetails.domain}
                        </span>
                      )}
                    </div>

                    {selectedTeam.projectDetails?.title ? (
                      <div className="space-y-2.5">
                        <div>
                          <span className="text-[11px] text-gray-400 block">Project Title</span>
                          <span className="font-bold text-white">{selectedTeam.projectDetails.title}</span>
                        </div>
                        <div>
                          <span className="text-[11px] text-gray-400 block mb-1">Description</span>
                          <p className="text-xs text-gray-200 leading-relaxed whitespace-pre-line bg-slate-900/60 border border-slate-800 rounded-xl p-2.5">
                            {selectedTeam.projectDetails.description}
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                          <a
                            href={selectedTeam.projectDetails.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-slate-700 text-cyan-300 flex items-center justify-between gap-1.5 font-semibold"
                          >
                            <span className="inline-flex items-center gap-1 truncate">
                              <Link2 size={12} className="shrink-0" /> GitHub Repo
                            </span>
                            <ExternalLink size={12} className="shrink-0" />
                          </a>
                          {selectedTeam.projectDetails.liveUrl ? (
                            <a
                              href={selectedTeam.projectDetails.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-slate-700 text-emerald-300 flex items-center justify-between gap-1.5 font-semibold"
                            >
                              <span className="inline-flex items-center gap-1 truncate">
                                <Globe size={12} className="shrink-0" /> Live URL
                              </span>
                              <ExternalLink size={12} className="shrink-0" />
                            </a>
                          ) : (
                            <div className="p-2 rounded-xl bg-slate-900/40 border border-slate-800 text-gray-500 flex items-center gap-1">
                              <Globe size={12} /> Live URL: N/A
                            </div>
                          )}
                          {selectedTeam.projectDetails.pptOrDemoUrl ? (
                            <a
                              href={selectedTeam.projectDetails.pptOrDemoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-slate-700 text-amber-300 flex items-center justify-between gap-1.5 font-semibold"
                            >
                              <span className="inline-flex items-center gap-1 truncate">
                                <Video size={12} className="shrink-0" /> PPT / Demo
                              </span>
                              <ExternalLink size={12} className="shrink-0" />
                            </a>
                          ) : (
                            <div className="p-2 rounded-xl bg-slate-900/40 border border-slate-800 text-gray-500 flex items-center gap-1">
                              <Video size={12} /> PPT / Demo: N/A
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center gap-2">
                        <AlertTriangle size={14} className="shrink-0 text-amber-400" />
                        <span>Project details pending (leader can submit/edit from Student Dashboard before 20 Feb 2027).</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-slate-800/50 rounded-2xl p-4 space-y-2">
                  <div className="text-xs font-bold uppercase text-cyan-400 flex items-center gap-1.5">
                    <Users size={14} />
                    <span>Squad Members ({selectedTeam.members?.length || 0} extra)</span>
                  </div>
                  {selectedTeam.members?.length > 0 ? (
                    <div className="divide-y divide-slate-800">
                      {selectedTeam.members.map((m, idx) => (
                        <div key={idx} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {m.photo && (
                              <a href={m.photo} target="_blank" rel="noopener noreferrer" className="shrink-0" title="View member photo">
                                <img
                                  src={m.photo}
                                  alt={m.name}
                                  className="w-8 h-8 rounded-lg object-cover border border-cyan-400/40"
                                />
                              </a>
                            )}
                            <span className="font-semibold text-gray-200 truncate">{idx + 2}. {m.name}</span>
                          </div>
                          <span className="text-gray-400 font-mono">
                            {m.email}{m.mobile ? ` · ${m.mobile}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">Solo participant (no extra members).</p>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedTeam(null)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </Motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
