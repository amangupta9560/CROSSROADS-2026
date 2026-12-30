import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  Bell,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  Code2,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Home,
  Instagram,
  KeyRound,
  LayoutDashboard,
  Linkedin,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import SeoHead from '../common/SeoHead.jsx';
import { eventsList } from '../events/eventsData.js';
import { prepareImageForUpload } from '../../utils/imageUpload.js';
import {
  clearStudentSession,
  evaluatePasswordRules,
  getStudentToken,
  saveStudentSession,
  STUDENT_ACTIVE_TEAM_KEY,
  studentApi
} from '../../utils/studentApi.js';
import StudentTeamManagement from './StudentTeamManagement.jsx';
import StudentRsvpPanel from './StudentRsvpPanel.jsx';
import StudentProjectDetailsCard from './StudentProjectDetailsCard.jsx';
import PasswordRulesChecklist, { PasswordInputWithToggle } from './PasswordRulesChecklist.jsx';

const REG_STATUS_PILL = {
  pending: { label: 'Pending', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  verified: { label: 'Verified', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  'checked-in': { label: 'Checked In', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  rejected: { label: 'Rejected', cls: 'bg-red-50 text-red-700 border-red-200' }
};

const RSVP_BADGE_MAP = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  grey: 'bg-slate-100 text-slate-700 border-slate-300'
};

const PRIORITY_STYLE = {
  urgent: 'bg-red-50 border-red-300 text-red-900',
  important: 'bg-amber-50 border-amber-300 text-amber-900',
  normal: 'bg-[#f5f6fa] border-[#223668]/15 text-[#1e293b]'
};

const PRIORITY_BADGE = {
  urgent: 'bg-red-600 text-white',
  important: 'bg-amber-600 text-white',
  normal: 'bg-[#223668] text-white'
};

const VALID_TABS = new Set([
  'overview',
  'details',
  'members',
  'rsvp',
  'announcements',
  'schedule',
  'certificates',
  'settings'
]);

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab');
  const urlTeamId = searchParams.get('teamId') || '';
  const urlRsvpToken = searchParams.get('rsvpToken') || '';

  const [activeTab, setActiveTab] = useState(VALID_TABS.has(initialTab) ? initialTab : 'overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [selectedRegId, setSelectedRegId] = useState('');
  const [regDetail, setRegDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [announcements, setAnnouncements] = useState([]);
  const [scheduleData, setScheduleData] = useState(null);

  // Account Settings Password Change & Profile Photo Upload
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [leaderPhotoUploading, setLeaderPhotoUploading] = useState(false);
  const leaderPhotoInputRef = useRef(null);

  const handleAuthRedirect = useCallback(
    (err) => {
      const status = err?.response?.status;
      const code = err?.response?.data?.code;
      if (status === 403 && code === 'PASSWORD_CHANGE_REQUIRED') {
        navigate('/student/change-password', { replace: true });
        return true;
      }
      if (status === 401) {
        clearStudentSession();
        toast.error('Session expired. Please log in again.');
        navigate('/student/login', { replace: true });
        return true;
      }
      return false;
    },
    [navigate]
  );

  const loadDashboardCore = useCallback(
    async ({ silent = false } = {}) => {
      if (!getStudentToken()) {
        navigate('/student/login', { replace: true });
        return;
      }
      if (!silent) setLoading(true);
      else setRefreshing(true);

      try {
        const [dashRes, annRes, schedRes] = await Promise.all([
          studentApi.get('/api/student/dashboard'),
          studentApi.get('/api/student/announcements'),
          studentApi.get('/api/student/event-schedule')
        ]);

        const dash = dashRes.data;
        setDashboardData(dash);
        setAnnouncements(annRes.data?.announcements || []);
        setScheduleData(schedRes.data || null);

        saveStudentSession({ student: dash.student });

        const regs = dash.registrations || [];
        if (regs.length > 0) {
          const savedTeamId = urlTeamId || sessionStorage.getItem(STUDENT_ACTIVE_TEAM_KEY) || '';
          const matched = regs.find(
            (r) =>
              r._id === selectedRegId ||
              (savedTeamId && r.teamId.toLowerCase() === savedTeamId.toLowerCase())
          );
          const pickId = matched ? matched._id : regs[0]._id;
          setSelectedRegId(pickId);
        }
      } catch (err) {
        if (!handleAuthRedirect(err)) {
          toast.error(err.response?.data?.msg || 'Failed to load Student Dashboard.');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [navigate, urlTeamId, selectedRegId, handleAuthRedirect]
  );

  const loadSelectedRegistrationDetails = useCallback(
    async (regId) => {
      if (!regId) return;
      setDetailLoading(true);
      try {
        const res = await studentApi.get(`/api/student/registrations/${regId}`);
        setRegDetail(res.data);
      } catch (err) {
        if (!handleAuthRedirect(err)) {
          toast.error(err.response?.data?.msg || 'Failed to load registration details.');
        }
      } finally {
        setDetailLoading(false);
      }
    },
    [handleAuthRedirect]
  );

  useEffect(() => {
    loadDashboardCore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedRegId) {
      loadSelectedRegistrationDetails(selectedRegId);
    }
  }, [selectedRegId, loadSelectedRegistrationDetails]);

  useEffect(() => {
    if (VALID_TABS.has(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const handleLogout = async () => {
    try {
      await studentApi.post('/api/student/logout');
    } catch {
      // Clear local session regardless
    } finally {
      clearStudentSession();
      toast.success('Signed out securely.');
      navigate('/student/login', { replace: true });
    }
  };

  const handleSettingsPasswordUpdate = async (e) => {
    e.preventDefault();
    const { allSatisfied } = evaluatePasswordRules(pwForm.newPassword, pwForm.confirmPassword);
    if (!allSatisfied || !pwForm.currentPassword) return;
    setPwSaving(true);
    try {
      const res = await studentApi.post('/api/student/change-password', pwForm);
      saveStudentSession({ token: res.data?.token, student: res.data?.student });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated! Other active sessions have been signed out.');
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  const handleLeaderPhotoChange = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    if (!rawFile || leaderPhotoUploading) return;

    setLeaderPhotoUploading(true);
    try {
      const prepared = await prepareImageForUpload(rawFile);
      const body = new FormData();
      body.append('photo', prepared);
      const res = await studentApi.post('/api/student/leader/photo', body, {
        timeout: 30000
      });
      toast.success(res.data?.msg || 'Your profile photo has been updated.');
      await loadDashboardCore({ silent: true });
      if (selectedRegId) {
        await loadSelectedRegistrationDetails(selectedRegId);
      }
    } catch (err) {
      toast.error(err.response?.data?.msg || err.message || 'Unable to update profile photo.');
    } finally {
      setLeaderPhotoUploading(false);
    }
  };

  const renderLeaderPhotoCard = (compact = false) => (
    <div
      className={`rounded-xl bg-[#f5f6fa] border border-[#223668]/15 flex flex-wrap items-center justify-between gap-3 ${
        compact ? 'p-3.5' : 'p-4'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {leaderPhotoUrl ? (
          <a
            href={leaderPhotoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0"
            title="View full profile photo"
          >
            <img
              src={leaderPhotoUrl}
              alt={leaderName}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border-2 border-[#c88c32]/70 shadow-xs bg-white"
            />
          </a>
        ) : (
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#223668] text-[#dec8a0] font-extrabold text-lg flex items-center justify-center shrink-0">
            {String(leaderName || 'L').charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <div className="text-xs font-extrabold text-[#223668] truncate">
            {leaderName}
          </div>
          <div className="text-[11px] text-[#64748b] truncate">
            {leaderPhotoUrl
              ? 'Leader profile photo uploaded (auto-cropped & compressed)'
              : 'No profile photo uploaded yet'}
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={leaderPhotoUploading}
        onClick={() => leaderPhotoInputRef.current?.click()}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#223668] hover:bg-[#16254b] text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 shrink-0"
      >
        {leaderPhotoUploading ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            <span>Uploading...</span>
          </>
        ) : (
          <>
            <Camera size={14} />
            <span>{leaderPhotoUrl ? 'Change My Photo' : 'Upload My Photo'}</span>
          </>
        )}
      </button>
    </div>
  );

  const registrations = useMemo(() => dashboardData?.registrations || [], [dashboardData]);
  const activeSummary = useMemo(
    () => registrations.find((r) => r._id === selectedRegId) || registrations[0] || null,
    [registrations, selectedRegId]
  );

  const activeReg = regDetail?.registration || activeSummary;
  const activeRsvp = regDetail?.rsvp || null;
  const socialLinks = dashboardData?.socialLinks || {};
  const leaderName = activeReg?.leader?.name || dashboardData?.student?.email || 'Team Leader';
  const leaderPhotoUrl = activeReg?.leader?.photo || activeSummary?.leader?.photo || '';
  const activeEventRulesPdf = useMemo(() => {
    if (!activeReg?.event) return null;
    const match = eventsList.find(
      (ev) => ev.eventSlug === activeReg.event || ev.urlSlug === activeReg.event
    );
    return match?.rulesPdf || null;
  }, [activeReg]);

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'details', label: 'Registration Details', icon: ClipboardList },
    { id: 'members', label: 'Team Members', icon: Users },
    { id: 'rsvp', label: 'RSVP & Attendance', icon: UserCheck },
    {
      id: 'announcements',
      label: 'Announcements & Updates',
      icon: Bell,
      badge: announcements.length
    },
    { id: 'schedule', label: 'Event Schedule', icon: Calendar },
    { id: 'certificates', label: 'Certificates', icon: Award },
    { id: 'settings', label: 'Account Settings', icon: Settings }
  ];

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f5f6fa] text-[#223668] p-6 sm:p-10">
        <div className="max-w-7xl mx-auto space-y-6 animate-pulse">
          <div className="h-20 bg-white rounded-2xl border border-[#223668]/10" />
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="h-96 bg-white rounded-2xl border border-[#223668]/10" />
            <div className="lg:col-span-3 h-96 bg-white rounded-2xl border border-[#223668]/10" />
          </div>
        </div>
      </main>
    );
  }

  const rsvpBadgeInfo = activeSummary?.rsvpStatus || { label: 'Not Initiated', tone: 'grey' };
  const regStatusInfo = REG_STATUS_PILL[activeSummary?.status || 'pending'] || REG_STATUS_PILL.pending;

  return (
    <div className="min-h-screen bg-[#f5f6fa] text-[#222222] flex flex-col">
      <SeoHead
        title="Student Dashboard | CROSSROADS 2k27"
        description="Official Team Leader Dashboard for CROSSROADS 2k27 team management and RSVP confirmation."
        path="/student/dashboard"
        robots="noindex, nofollow"
      />

      <input
        ref={leaderPhotoInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleLeaderPhotoChange}
        className="sr-only"
      />

      {/* Sticky Branded Header */}
      <header className="sticky top-0 z-30 bg-[#151f38] text-white border-b-2 border-[#c88c32] shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden shrink-0 p-2 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              <Menu size={18} />
            </button>
            {leaderPhotoUrl && (
              <img
                src={leaderPhotoUrl}
                alt={leaderName}
                className="w-9 h-9 rounded-lg object-cover border border-[#dec8a0]/60 shrink-0 hidden sm:block"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="lc-font-display font-black tracking-tight text-sm sm:text-lg text-white whitespace-nowrap">
                  CROSSROADS <span className="text-[#dec8a0]">2k27</span>
                </span>
                <span className="hidden sm:inline-block shrink-0 px-2 py-0.5 rounded bg-[#c88c32]/25 border border-[#dec8a0]/40 text-[#dec8a0] font-mono text-[10px] font-bold uppercase">
                  Leader Portal
                </span>
              </div>
              <div className="text-[11px] text-white/75 flex flex-wrap items-center gap-x-1.5 min-w-0">
                <span className="font-semibold text-white truncate max-w-[140px] sm:max-w-none">{leaderName}</span>
                {activeSummary && (
                  <>
                    <span>&bull;</span>
                    <span className="font-mono text-[#dec8a0] whitespace-nowrap">{activeSummary.teamId}</span>
                    <span className="hidden sm:inline">&bull;</span>
                    <span className="hidden sm:inline truncate max-w-[200px] xl:max-w-none">{activeSummary.eventName}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Multi-Event Switcher */}
            {registrations.length > 1 && (
              <select
                aria-label="Switch Active Registered Event"
                value={selectedRegId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedRegId(id);
                  const regObj = registrations.find((r) => r._id === id);
                  if (regObj?.teamId) sessionStorage.setItem(STUDENT_ACTIVE_TEAM_KEY, regObj.teamId);
                }}
                className="bg-[#223668] border border-[#dec8a0]/45 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white outline-none cursor-pointer"
              >
                {registrations.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.eventName} ({r.teamId})
                  </option>
                ))}
              </select>
            )}

            {activeSummary && (
              <>
                <span className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${regStatusInfo.cls}`}>
                  Reg: {regStatusInfo.label}
                </span>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                    RSVP_BADGE_MAP[rsvpBadgeInfo.tone] || RSVP_BADGE_MAP.grey
                  }`}
                >
                  RSVP: {rsvpBadgeInfo.label}
                </span>
              </>
            )}

            <button
              type="button"
              onClick={() => selectTab('announcements')}
              title="Notifications & Announcements"
              className="relative p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <Bell size={16} />
              {announcements.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#c88c32] text-white text-[9px] font-bold flex items-center justify-center">
                  {announcements.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                loadDashboardCore({ silent: true });
                if (selectedRegId) loadSelectedRegistrationDetails(selectedRegId);
              }}
              title="Refresh Portal"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>

            <Link
              to="/"
              title="Public Website"
              className="hidden sm:inline-flex p-2 rounded-lg bg-white/10 hover:bg-white/20 text-[#dec8a0]"
            >
              <Home size={16} />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 bg-white border border-[#223668]/15 rounded-2xl p-3 shadow-sm space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#223668] text-white shadow-sm'
                    : 'text-[#334155] hover:bg-[#f5f6fa] hover:text-[#223668]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon size={16} className={isActive ? 'text-[#dec8a0]' : 'text-[#c88c32]'} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? 'bg-[#c88c32] text-white' : 'bg-[#223668]/10 text-[#223668]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-[#223668]/12">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition cursor-pointer"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <Motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-[#0f172a]/70 lg:hidden flex"
            >
              <Motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="w-72 max-w-[85vw] bg-white h-[100dvh] max-h-[100dvh] p-4 flex flex-col justify-between gap-4 shadow-2xl overflow-y-auto overscroll-contain"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-3 border-b border-[#223668]/12">
                    <span className="font-black text-[#223668]">
                      CROSSROADS <span className="text-[#c88c32]">2k27</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-1.5 rounded-lg text-[#64748b] hover:bg-[#f5f6fa]"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <div className="space-y-1">
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectTab(item.id)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                            isActive
                              ? 'bg-[#223668] text-white'
                              : 'text-[#334155] hover:bg-[#f5f6fa]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon size={16} />
                            <span>{item.label}</span>
                          </span>
                          {item.badge > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#c88c32] text-white">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-red-600 bg-red-50"
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </Motion.div>
              <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
            </Motion.div>
          )}
        </AnimatePresence>

        {/* Active Panel Workspace */}
        <main className="lg:col-span-9 space-y-5 min-w-0">
          {/* Empty State if somehow no registrations linked */}
          {registrations.length === 0 ? (
            <div className="bg-white border border-[#223668]/15 rounded-2xl p-10 text-center space-y-3">
              <HelpCircle size={32} className="mx-auto text-[#c88c32]" />
              <h2 className="text-lg font-extrabold text-[#223668]">No Linked Event Registrations</h2>
              <p className="text-xs text-[#64748b] max-w-md mx-auto">
                No active team registrations were found under your Team Leader email. Register for an event or contact support.
              </p>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#223668] text-white text-xs font-bold"
              >
                <span>Register for CROSSROADS 2k27</span>
              </Link>
            </div>
          ) : (
            <>
              {/* 1. OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#c88c32]">
                      Welcome, {leaderName}
                    </span>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-[#223668] mt-0.5">
                      Team Leader Portal Overview
                    </h1>
                    <p className="text-xs text-[#64748b] mt-1">
                      You have <strong>{registrations.length}</strong> authorized event registration(s). Use this portal to manage team members before lock deadlines and complete pre-event RSVP confirmation.
                    </p>

                    <div className="mt-4">{renderLeaderPhotoCard(true)}</div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                      <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/12">
                        <span className="text-[10px] font-bold uppercase text-[#64748b] block">Active Team ID</span>
                        <span className="font-mono font-extrabold text-[#223668] text-base">
                          {activeSummary?.teamId}
                        </span>
                      </div>
                      <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/12">
                        <span className="text-[10px] font-bold uppercase text-[#64748b] block">Registration Status</span>
                        <span className="font-bold text-[#223668] text-base">{regStatusInfo.label}</span>
                      </div>
                      <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/12">
                        <span className="text-[10px] font-bold uppercase text-[#64748b] block">RSVP Status</span>
                        <span className="font-bold text-[#223668] text-base">{rsvpBadgeInfo.label}</span>
                      </div>
                    </div>

                    {activeSummary?.event === 'project-exhibition' && (
                      <div
                        className={`mt-4 p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs ${
                          activeSummary?.projectDetails?.title
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50 border-amber-300 text-amber-900'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <Code2 size={16} className="shrink-0 mt-0.5 text-[#c88c32]" />
                          <div>
                            {activeSummary?.projectDetails?.title ? (
                              <>
                                <div className="font-bold text-[#223668]">
                                  Project Exhibition: {activeSummary.projectDetails.title}
                                </div>
                                <div className="text-[11px] text-emerald-800 mt-0.5">
                                  Domain: <strong>{activeSummary.projectDetails.domain}</strong> · Editable before 20 Feb 2027
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="font-bold text-amber-950">
                                  Project Exhibition Details Pending
                                </div>
                                <div className="text-[11px] text-amber-800 mt-0.5">
                                  Submit your Project Title, Description, Domain &amp; GitHub repository link before 20 Feb 2027.
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => selectTab('details')}
                          className="px-3.5 py-2 rounded-lg bg-[#223668] hover:bg-[#16254b] text-white text-[11px] font-bold uppercase tracking-wider shrink-0 cursor-pointer"
                        >
                          {activeSummary?.projectDetails?.title ? 'View / Edit Project' : 'Add Project Details →'}
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2.5 mt-5">
                      <button
                        type="button"
                        onClick={() => selectTab('rsvp')}
                        className="px-4 py-2.5 rounded-xl bg-[#c88c32] hover:bg-[#b57b28] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        Go to RSVP Confirmation &rarr;
                      </button>
                      {activeSummary?.event === 'project-exhibition' && (
                        <button
                          type="button"
                          onClick={() => selectTab('details')}
                          className="px-4 py-2.5 rounded-xl bg-[#006064] hover:bg-[#004d50] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                        >
                          Project Exhibition Details
                        </button>
                      )}
                      {!activeSummary?.isSolo && (
                        <button
                          type="button"
                          onClick={() => selectTab('members')}
                          className="px-4 py-2.5 rounded-xl bg-[#223668] hover:bg-[#16254b] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                        >
                          Manage Team Members
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => selectTab('announcements')}
                        className="px-4 py-2.5 rounded-xl border border-[#223668]/20 text-[#223668] hover:bg-[#f5f6fa] text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        View Announcements ({announcements.length})
                      </button>
                    </div>
                  </div>

                  {/* Quick Summary of Authorized Registrations */}
                  <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm">
                    <h2 className="text-sm font-extrabold text-[#223668] uppercase tracking-wider mb-3">
                      Your Registered Events ({registrations.length})
                    </h2>
                    <div className="space-y-2.5">
                      {registrations.map((reg) => {
                        const isSelected = reg._id === selectedRegId;
                        const rs = RSVP_BADGE_MAP[reg.rsvpStatus?.tone] || RSVP_BADGE_MAP.grey;
                        return (
                          <div
                            key={reg._id}
                            onClick={() => setSelectedRegId(reg._id)}
                            className={`p-4 rounded-xl border transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                              isSelected
                                ? 'bg-[#eff6ff] border-[#223668]'
                                : 'bg-[#f5f6fa] border-[#223668]/12 hover:border-[#223668]/40'
                            }`}
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-extrabold text-sm text-[#223668]">{reg.eventName}</span>
                                <span className="font-mono text-xs font-bold text-[#176b9b]">{reg.teamId}</span>
                                {!reg.isSolo && (
                                  <span className="text-xs text-[#64748b]">&bull; {reg.teamName}</span>
                                )}
                              </div>
                              <div className="text-xs text-[#64748b] mt-0.5">
                                {reg.isSolo ? 'Solo Entry' : `${reg.teamSize} Participant(s)`} &bull; Registered{' '}
                                {new Date(reg.appliedAt).toLocaleDateString('en-IN')}
                              </div>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border self-start sm:self-center ${rs}`}>
                              RSVP: {reg.rsvpStatus?.label || 'Not Initiated'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 2. REGISTRATION DETAILS TAB (READ-ONLY) */}
              {activeTab === 'details' && activeReg && (
                <div className="space-y-5">
                  <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#223668]/12">
                      <div>
                        <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#c88c32]">
                          Read-Only Authorized Record
                        </span>
                        <h2 className="text-xl font-extrabold text-[#223668]">Registration Details</h2>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-bold text-slate-600">
                        <Lock size={13} /> Protected Official Record
                      </span>
                    </div>

                    {detailLoading ? (
                      <p className="text-xs text-[#64748b]">Loading details...</p>
                    ) : (
                      <>
                        {/* Team Information */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 space-y-2">
                            <h3 className="font-extrabold text-[#223668] uppercase tracking-wider text-xs pb-1 border-b border-[#223668]/12">
                              {activeReg.isSolo ? 'Registration Information' : 'Team Information'}
                            </h3>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Registration ID:</span>
                              <span className="font-mono font-bold text-[#223668]">{activeReg.teamId}</span>
                            </div>
                            {!activeReg.isSolo && (
                              <div className="flex justify-between gap-2">
                                <span className="text-[#64748b]">Team Name:</span>
                                <span className="font-bold text-[#223668]">{activeReg.teamName}</span>
                              </div>
                            )}
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Event Name:</span>
                              <span className="font-bold text-[#176b9b]">{activeReg.eventName}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Participation Format:</span>
                              <span className="font-bold text-[#223668]">
                                {activeReg.isSolo ? 'Solo Participant' : `Team (${activeReg.teamSize} Members)`}
                              </span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Registration Date:</span>
                              <span>{new Date(activeReg.appliedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Registration Status:</span>
                              <span className="font-bold text-[#223668] uppercase">{activeReg.status || 'pending'}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">RSVP Status:</span>
                              <span className="font-bold text-[#c88c32]">
                                {activeRsvp?.displayStatus?.label || rsvpBadgeInfo.label}
                              </span>
                            </div>
                          </div>

                          {/* Team Leader Information */}
                          <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 space-y-2">
                            <h3 className="font-extrabold text-[#223668] uppercase tracking-wider text-xs pb-1 border-b border-[#223668]/12">
                              {activeReg.isSolo ? 'Participant Information' : 'Team Leader Information'}
                            </h3>
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {leaderPhotoUrl ? (
                                  <a href={leaderPhotoUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
                                    <img
                                      src={leaderPhotoUrl}
                                      alt={activeReg.leader?.name || 'Team Leader'}
                                      className="w-12 h-12 rounded-xl object-cover border border-[#c88c32]/60 shadow-xs"
                                    />
                                  </a>
                                ) : (
                                  <div className="w-12 h-12 rounded-xl bg-[#223668]/10 text-[#223668] font-bold flex items-center justify-center shrink-0">
                                    {String(leaderName || 'L').charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <span className="text-[11px] font-semibold text-[#223668]">
                                  {leaderPhotoUrl ? 'Profile Photo Uploaded' : 'No Photo Uploaded'}
                                </span>
                              </div>
                              <button
                                type="button"
                                disabled={leaderPhotoUploading}
                                onClick={() => leaderPhotoInputRef.current?.click()}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#223668] hover:bg-[#16254b] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                              >
                                {leaderPhotoUploading ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}
                                <span>{leaderPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                              </button>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Full Name:</span>
                              <span className="font-bold text-[#223668]">{activeReg.leader?.name}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Email Address:</span>
                              <span className="font-mono text-[#223668] truncate">{activeReg.leader?.email}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Mobile Number:</span>
                              <span className="font-mono">{activeReg.leader?.mobile}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Institution:</span>
                              <span className="text-right truncate max-w-[200px]">{activeReg.college}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span className="text-[#64748b]">Academic Info:</span>
                              <span>
                                {[activeReg.course, activeReg.branch, activeReg.year].filter(Boolean).join(' • ')}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Team Member Info (hidden for solo events) */}
                        {!activeReg.isSolo && (
                          <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 space-y-2.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="font-extrabold text-[#223668] uppercase tracking-wider">
                                Registered Team Members ({(activeReg.members || []).length})
                              </h3>
                              {(activeReg.members || []).length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => selectTab('members')}
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#176b9b] hover:text-[#223668] underline cursor-pointer"
                                >
                                  <Camera size={12} />
                                  <span>Change Member Photos &amp; Details</span>
                                </button>
                              )}
                            </div>
                            {(activeReg.members || []).length === 0 ? (
                              <p className="text-[#64748b]">No additional team members listed.</p>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                  <thead>
                                    <tr className="border-b border-[#223668]/15 text-[#64748b]">
                                      <th className="py-2 pr-3">Member Name</th>
                                      <th className="py-2 pr-3">Email Address</th>
                                      <th className="py-2">Mobile Number</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {activeReg.members.map((m, idx) => (
                                      <tr key={m.memberId || idx} className="border-b border-[#223668]/10 last:border-0">
                                        <td className="py-2 pr-3 font-bold text-[#223668]">
                                          <div className="flex items-center gap-2">
                                            {m.photo && (
                                              <img
                                                src={m.photo}
                                                alt={m.name}
                                                className="w-7 h-7 rounded-md object-cover border border-[#223668]/20 shrink-0"
                                              />
                                            )}
                                            <span>{m.name}</span>
                                          </div>
                                        </td>
                                        <td className="py-2 pr-3 font-mono text-[#475569]">{m.email}</td>
                                        <td className="py-2 font-mono text-[#475569]">{m.mobile}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}

                        {activeReg.event === 'project-exhibition' && (
                          <StudentProjectDetailsCard
                            registration={activeReg}
                            onUpdated={() => {
                              loadDashboardCore({ silent: true });
                              loadSelectedRegistrationDetails(activeReg._id);
                            }}
                          />
                        )}

                        <p className="text-[11px] text-[#64748b]">
                          Core registration fields (Team ID, Team Name, Event, Leader credentials, and Registration Status) are locked and can only be adjusted by event administrators.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* 3. TEAM MEMBERS MANAGEMENT TAB */}
              {activeTab === 'members' && activeReg && (
                <StudentTeamManagement
                  registration={activeReg}
                  modificationLogs={regDetail?.modificationLogs || []}
                  onUpdated={() => {
                    loadDashboardCore({ silent: true });
                    loadSelectedRegistrationDetails(activeReg._id);
                  }}
                />
              )}

              {/* 4. RSVP & ATTENDANCE CONFIRMATION TAB */}
              {activeTab === 'rsvp' && selectedRegId && (
                <StudentRsvpPanel
                  registrationId={selectedRegId}
                  rsvpToken={urlRsvpToken}
                  onUpdated={() => {
                    loadDashboardCore({ silent: true });
                    loadSelectedRegistrationDetails(selectedRegId);
                  }}
                />
              )}

              {/* 5. ANNOUNCEMENTS & UPDATES TAB */}
              {activeTab === 'announcements' && (
                <div className="space-y-5">
                  <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
                    <div>
                      <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#c88c32]">
                        Official Fest Bulletins
                      </span>
                      <h2 className="text-xl font-extrabold text-[#223668]">
                        Announcements &amp; Updates
                      </h2>
                      <p className="text-xs text-[#64748b] mt-0.5">
                        Global fest bulletins plus event-specific and team-specific notices relevant to your registrations.
                      </p>
                    </div>

                    {announcements.length === 0 ? (
                      <div className="p-8 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 text-center space-y-1.5">
                        <Bell size={26} className="mx-auto text-[#64748b]" />
                        <p className="text-sm font-bold text-[#223668]">No Announcements Yet</p>
                        <p className="text-xs text-[#64748b]">
                          Important fest updates from the Admin Control Room will appear here automatically.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {announcements.map((a) => (
                          <div
                            key={a._id}
                            className={`p-4 rounded-xl border space-y-2 ${PRIORITY_STYLE[a.priority] || PRIORITY_STYLE.normal}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    PRIORITY_BADGE[a.priority] || PRIORITY_BADGE.normal
                                  }`}
                                >
                                  {a.priority}
                                </span>
                                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-white border border-[#223668]/15 text-[#223668]">
                                  {a.targetType === 'global'
                                    ? 'All Participants'
                                    : a.targetType === 'event'
                                      ? (a.eventNames || []).join(', ') || 'Event Notice'
                                      : 'Direct Team Notice'}
                                </span>
                              </div>
                              <span className="font-mono text-[11px] text-[#64748b]">
                                {new Date(a.publishedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
                              </span>
                            </div>
                            <h3 className="font-extrabold text-sm text-[#223668]">{a.title}</h3>
                            <p className="text-xs leading-relaxed whitespace-pre-wrap">{a.message}</p>
                            {a.attachmentUrl && (
                              <a
                                href={a.attachmentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#176b9b] underline"
                              >
                                <ExternalLink size={13} />
                                <span>{a.attachmentLabel || 'Open Attachment / Link'}</span>
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Official Social Media Card */}
                  <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm space-y-3">
                    <h3 className="text-sm font-extrabold text-[#223668] uppercase tracking-wider">
                      Official CROSSROADS 2k27 &amp; TechFusion Channels
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      <a
                        href={socialLinks.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 hover:border-[#223668] flex items-center gap-2.5 font-bold text-[#223668]"
                      >
                        <Globe size={16} className="text-[#c88c32]" />
                        <span>Official Website</span>
                      </a>
                      <a
                        href={socialLinks.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 hover:border-[#223668] flex items-center gap-2.5 font-bold text-[#223668]"
                      >
                        <Instagram size={16} className="text-[#c88c32]" />
                        <span>Instagram (@hitech_college_)</span>
                      </a>
                      <a
                        href={socialLinks.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 hover:border-[#223668] flex items-center gap-2.5 font-bold text-[#223668]"
                      >
                        <Linkedin size={16} className="text-[#c88c32]" />
                        <span>LinkedIn Page</span>
                      </a>
                      <a
                        href={socialLinks.whatsappGroupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 hover:border-[#223668] flex items-center gap-2.5 font-bold text-[#006064]"
                      >
                        <MessageCircle size={16} className="text-[#006064]" />
                        <span>Official WhatsApp Group</span>
                      </a>
                      <a
                        href={`mailto:${socialLinks.officialEmail}`}
                        className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 hover:border-[#223668] flex items-center gap-2.5 font-bold text-[#223668]"
                      >
                        <Mail size={16} className="text-[#c88c32]" />
                        <span className="truncate">{socialLinks.officialEmail}</span>
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. EVENT SCHEDULE & INFORMATION TAB */}
              {activeTab === 'schedule' && (
                <div className="space-y-5">
                  <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#223668]/12">
                      <div>
                        <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#c88c32]">
                          Your Registered Event Briefings
                        </span>
                        <h2 className="text-xl font-extrabold text-[#223668]">
                          Event Schedule, Venue &amp; Rules
                        </h2>
                      </div>
                      {activeEventRulesPdf && (
                        <a
                          href={activeEventRulesPdf}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#223668] text-white text-xs font-bold"
                        >
                          <FileText size={14} />
                          <span>Open Official Rules PDF</span>
                        </a>
                      )}
                    </div>

                    <div className="space-y-4">
                      {(scheduleData?.registeredEvents || []).map((ev) => (
                        <div
                          key={ev.registrationId}
                          className="p-4 sm:p-5 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 space-y-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-white border border-[#223668]/15 text-[#c88c32]">
                                {ev.category}
                              </span>
                              <h3 className="text-base font-extrabold text-[#223668] mt-1">
                                {ev.name} &bull; <span className="font-mono text-[#176b9b]">{ev.teamId}</span>
                              </h3>
                            </div>
                            <a
                              href={ev.whatsappGroupUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-[#006064] text-white font-bold inline-flex items-center gap-1.5"
                            >
                              <MessageCircle size={13} />
                              <span>WhatsApp Group</span>
                            </a>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                            <div className="p-2.5 rounded-lg bg-white border border-[#223668]/10">
                              <span className="text-[10px] uppercase font-bold text-[#64748b] block">Date</span>
                              <span className="font-bold text-[#223668]">{ev.eventDate}</span>
                            </div>
                            <div className="p-2.5 rounded-lg bg-white border border-[#223668]/10">
                              <span className="text-[10px] uppercase font-bold text-[#64748b] block">Reporting Time</span>
                              <span className="font-bold text-[#223668]">{ev.reportingTime}</span>
                            </div>
                            <div className="p-2.5 rounded-lg bg-white border border-[#223668]/10">
                              <span className="text-[10px] uppercase font-bold text-[#64748b] block">Timing</span>
                              <span className="font-bold text-[#223668]">
                                {ev.startTime}{ev.endTime ? ` – ${ev.endTime}` : ''}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-lg bg-white border border-[#223668]/10">
                              <span className="text-[10px] uppercase font-bold text-[#64748b] block">Venue</span>
                              <span className="font-bold text-[#223668] flex items-center gap-1">
                                <MapPin size={12} className="text-[#c88c32] shrink-0" />
                                <span>{ev.venue}</span>
                              </span>
                            </div>
                          </div>

                          <div className="p-3 rounded-lg bg-white border border-[#223668]/10 space-y-1.5">
                            <div>
                              <strong className="text-[#223668]">Event Rules:</strong>{' '}
                              <span className="text-[#475569]">{ev.rules}</span>
                            </div>
                            <div>
                              <strong className="text-[#223668]">Reporting Instructions:</strong>{' '}
                              <span className="text-[#475569]">{ev.reportingInstructions}</span>
                            </div>
                            {ev.coordinatorContact && (
                              <div className="pt-1 flex flex-wrap items-center gap-3 text-[#006064] font-semibold">
                                <span className="inline-flex items-center gap-1">
                                  <Phone size={12} /> Coordinator: {ev.coordinatorContact.name}
                                </span>
                                {ev.coordinatorContact.phone && <span>{ev.coordinatorContact.phone}</span>}
                                {ev.coordinatorContact.email && <span>{ev.coordinatorContact.email}</span>}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2">
                      <Link
                        to="/schedule"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#176b9b] underline"
                      >
                        <Calendar size={14} />
                        <span>View Full 2-Day Fest Schedule &rarr;</span>
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* 7. CERTIFICATES MODULE (COMING SOON PLACEHOLDER ONLY) */}
              {activeTab === 'certificates' && (
                <div className="bg-white border border-[#223668]/15 rounded-2xl p-8 sm:p-12 shadow-sm text-center space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-[#f5f6fa] border border-[#223668]/15 flex items-center justify-center text-[#c88c32]">
                    <Trophy size={32} />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-300 text-slate-700 font-mono text-[11px] font-bold uppercase tracking-wider">
                    <Sparkles size={13} className="text-[#c88c32]" />
                    Module Unavailable • Coming Soon
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#223668]">
                    CROSSROADS 2k27 Certificates
                  </h2>
                  <p className="text-sm text-[#475569] max-w-lg mx-auto leading-relaxed font-medium">
                    {dashboardData?.certificateNotice ||
                      'Participation and achievement certificates will be available after the successful completion of CROSSROADS 2k27.'}
                  </p>
                  <div className="inline-block px-4 py-2 rounded-lg bg-[#f5f6fa] border border-[#223668]/10 text-xs text-[#64748b]">
                    Certificate downloads will unlock here after event completion and physical attendance verification.
                  </div>
                </div>
              )}

              {/* 8. ACCOUNT SETTINGS TAB */}
              {activeTab === 'settings' && (
                <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#223668]/12">
                    <div>
                      <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#c88c32]">
                        Team Leader Account Security
                      </span>
                      <h2 className="text-xl font-extrabold text-[#223668]">Account Settings</h2>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                      <CheckCircle2 size={13} /> Verified Leader Account
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 text-xs space-y-1.5">
                    <div>
                      <strong className="text-[#223668]">Login Email:</strong>{' '}
                      <span className="font-mono">{dashboardData?.student?.email}</span>
                    </div>
                    <div>
                      <strong className="text-[#223668]">Last Password Change:</strong>{' '}
                      <span>
                        {dashboardData?.student?.passwordChangedAt
                          ? new Date(dashboardData.student.passwordChangedAt).toLocaleString('en-IN', {
                              timeZone: 'Asia/Kolkata'
                            })
                          : 'Verified'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-sm font-extrabold text-[#223668] flex items-center gap-2">
                      <Camera size={16} className="text-[#c88c32]" />
                      Team Leader Profile Photo
                    </h3>
                    {renderLeaderPhotoCard()}
                  </div>

                  <form onSubmit={handleSettingsPasswordUpdate} className="space-y-4 max-w-xl">
                    <h3 className="text-sm font-extrabold text-[#223668] flex items-center gap-2">
                      <KeyRound size={16} className="text-[#c88c32]" />
                      Change Password
                    </h3>

                    <PasswordInputWithToggle
                      label="Current Password *"
                      name="currentPassword"
                      value={pwForm.currentPassword}
                      onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                      placeholder="Enter current password"
                      autoComplete="current-password"
                    />

                    <PasswordInputWithToggle
                      label="Enter New Password *"
                      name="newPassword"
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                      placeholder="Enter strong new password"
                    />

                    <PasswordInputWithToggle
                      label="Re-enter New Password *"
                      name="confirmPassword"
                      value={pwForm.confirmPassword}
                      onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      placeholder="Re-enter exact new password"
                    />

                    <PasswordRulesChecklist
                      newPassword={pwForm.newPassword}
                      confirmPassword={pwForm.confirmPassword}
                    />

                    <button
                      type="submit"
                      disabled={
                        pwSaving ||
                        !pwForm.currentPassword ||
                        !evaluatePasswordRules(pwForm.newPassword, pwForm.confirmPassword).allSatisfied
                      }
                      className="px-6 py-3 rounded-xl bg-[#223668] hover:bg-[#16254b] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <ShieldCheck size={15} />
                      <span>{pwSaving ? 'Updating Password...' : 'Update Password'}</span>
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
