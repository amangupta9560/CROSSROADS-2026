import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X
} from 'lucide-react';

export default function CoordinatorRsvpPanel({
  backendUrl,
  getHeaders,
  selectedEventId,
  eventName,
  onAuthError
}) {
  const [loading, setLoading] = useState(true);
  const [busyDownload, setBusyDownload] = useState('');
  const [stats, setStats] = useState(null);
  const [activeSnapshot, setActiveSnapshot] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [totalMatched, setTotalMatched] = useState(0);

  const [search, setSearch] = useState('');
  const [rsvpStatus, setRsvpStatus] = useState('all');
  const [eligibilityStatus, setEligibilityStatus] = useState('all');
  const [collegeType, setCollegeType] = useState('all');
  const [detailModal, setDetailModal] = useState(null);

  const loadData = useCallback(async () => {
    if (!selectedEventId) return;
    const cfg = getHeaders();
    if (!cfg) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        eventId: selectedEventId,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(rsvpStatus !== 'all' ? { rsvpStatus } : {}),
        ...(eligibilityStatus !== 'all' ? { eligibilityStatus } : {}),
        ...(collegeType !== 'all' ? { collegeType } : {})
      });
      const [dashRes, listRes] = await Promise.all([
        axios.get(`${backendUrl}/api/coordinator/rsvp/dashboard?eventId=${selectedEventId}`, cfg),
        axios.get(`${backendUrl}/api/coordinator/rsvp/registrations?${qs.toString()}`, cfg)
      ]);
      setStats(dashRes.data?.stats || null);
      setActiveSnapshot(dashRes.data?.activeSnapshot || null);
      setRegistrations(listRes.data?.registrations || []);
      setTotalMatched(listRes.data?.totalMatched || 0);
    } catch (err) {
      if (!onAuthError?.(err)) {
        toast.error(err.response?.data?.msg || 'Failed to load RSVP records.');
      }
    } finally {
      setLoading(false);
    }
  }, [
    backendUrl,
    getHeaders,
    selectedEventId,
    search,
    rsvpStatus,
    eligibilityStatus,
    collegeType,
    onAuthError
  ]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleScopedDownload = async (key, endpointPath, filename) => {
    const cfg = getHeaders();
    if (!cfg) return;
    setBusyDownload(key);
    try {
      const qs = new URLSearchParams({
        eventId: selectedEventId,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(rsvpStatus !== 'all' ? { rsvpStatus } : {}),
        ...(eligibilityStatus !== 'all' ? { eligibilityStatus } : {}),
        ...(collegeType !== 'all' ? { collegeType } : {})
      });
      const res = await axios.get(`${backendUrl}${endpointPath}&${qs.toString()}`, {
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
      if (!onAuthError?.(err)) {
        let msg = 'Download failed.';
        if (err.response?.data instanceof Blob) {
          try {
            msg = JSON.parse(await err.response.data.text()).msg || msg;
          } catch {
            // ignore
          }
        } else {
          msg = err.response?.data?.msg || msg;
        }
        toast.error(msg);
      }
    } finally {
      setBusyDownload('');
    }
  };

  const viewTeamRsvpDetail = async (id) => {
    const cfg = getHeaders();
    if (!cfg) return;
    try {
      const res = await axios.get(
        `${backendUrl}/api/coordinator/rsvp/registrations/${id}?eventId=${selectedEventId}`,
        cfg
      );
      setDetailModal(res.data);
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to load team RSVP details.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Strict Read-Only + Snapshot Status Banner */}
      <div className="p-4 rounded-2xl bg-emerald-950/35 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-200">
        <div className="flex items-start gap-2.5">
          <ShieldCheck size={17} className="text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-white block">
              RSVP &amp; Confirmed Attendance (Read-Only · {eventName})
            </strong>
            <span>
              Event coordinators can inspect participant-wise confirmations and download official attendance sheets. Modifications and campaigns remain Admin-only.
            </span>
          </div>
        </div>
        {activeSnapshot && (
          <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 font-mono text-[11px] font-bold text-emerald-200 shrink-0">
            Active Snapshot v{activeSnapshot.snapshotVersion} ({activeSnapshot.confirmedParticipantCount} Confirmed)
          </span>
        )}
      </div>

      {/* 9 Event-Scoped KPIs */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {[
            { label: 'Total Teams', val: stats.totalRegisteredTeams, sub: `${stats.totalRegisteredParticipants} registered` },
            { label: 'RSVP Completed Teams', val: stats.rsvpCompletedTeams, sub: `${stats.rsvpPendingTeams} pending` },
            { label: 'Confirmed Attending', val: stats.confirmedAttendingParticipants, sub: `${stats.participantsNotAttending} not attending` },
            { label: 'Replaced Participants', val: stats.replacedParticipants, sub: `${stats.rsvpCompletionPercentage}% completion` },
            { label: 'Admin Review Flags', val: stats.teamsRequiringAdminReview, sub: 'Separated until resolved' }
          ].map((k, idx) => (
            <div key={idx} className="bg-slate-900/80 border border-emerald-500/20 rounded-xl p-3.5">
              <span className="text-[10px] uppercase font-bold text-gray-400 block">{k.label}</span>
              <span className="text-2xl font-black text-white block mt-0.5">{k.val}</span>
              <span className="text-[11px] text-emerald-300 mt-0.5 block">{k.sub}</span>
            </div>
          ))}
        </div>
      )}

      {/* Attendance & RSVP Export Action Strip */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          disabled={Boolean(busyDownload)}
          onClick={() =>
            handleScopedDownload(
              'rsvp-pdf',
              '/api/coordinator/rsvp/attendance-sheet?dataset=rsvp_confirmed',
              `CROSSROADS_2k27_${selectedEventId}_RSVP_Confirmed_Attendance.pdf`
            )
          }
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {busyDownload === 'rsvp-pdf' ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
          <span>RSVP-Confirmed Sheet (PDF)</span>
        </button>

        <button
          type="button"
          disabled={Boolean(busyDownload)}
          onClick={() =>
            handleScopedDownload(
              'rsvp-xlsx',
              '/api/coordinator/rsvp/attendance-excel?dataset=rsvp_confirmed',
              `CROSSROADS_2k27_${selectedEventId}_RSVP_Confirmed_Attendance.xlsx`
            )
          }
          className="px-3.5 py-2 rounded-xl bg-emerald-900/80 hover:bg-emerald-800 text-emerald-100 border border-emerald-500/40 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {busyDownload === 'rsvp-xlsx' ? <Loader2 size={14} className="animate-spin" /> : <FileSpreadsheet size={14} />}
          <span>RSVP-Confirmed Excel</span>
        </button>

        <button
          type="button"
          disabled={Boolean(busyDownload)}
          onClick={() =>
            handleScopedDownload(
              'comp-pdf',
              '/api/coordinator/rsvp/attendance-sheet?dataset=complete',
              `CROSSROADS_2k27_${selectedEventId}_Complete_Attendance.pdf`
            )
          }
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <FileText size={14} />
          <span>Complete Registration PDF</span>
        </button>

        <button
          type="button"
          disabled={Boolean(busyDownload)}
          onClick={() =>
            handleScopedDownload(
              'comp-xlsx',
              '/api/coordinator/rsvp/attendance-excel?dataset=complete',
              `CROSSROADS_2k27_${selectedEventId}_Complete_Attendance.xlsx`
            )
          }
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <FileSpreadsheet size={14} />
          <span>Complete Registration Excel</span>
        </button>

        <button
          type="button"
          disabled={Boolean(busyDownload)}
          onClick={() =>
            handleScopedDownload(
              'rsvp-data',
              '/api/coordinator/rsvp/export?includeAll=1',
              `CROSSROADS_2k27_${selectedEventId}_RSVP_Data.xlsx`
            )
          }
          className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <FileSpreadsheet size={14} />
          <span>Download Event RSVP Data</span>
        </button>
      </div>

      {/* Filters + Records Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Team ID, Leader, Email..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-white"
            />
          </div>
          <select
            value={rsvpStatus}
            onChange={(e) => setRsvpStatus(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
          >
            <option value="all">All RSVP Statuses</option>
            <option value="not_initiated">Not Initiated</option>
            <option value="awaiting_response">Awaiting Response</option>
            <option value="submitted">RSVP Submitted</option>
            <option value="verification_pending">Verification Pending</option>
            <option value="verified">Verification Completed</option>
          </select>
          <select
            value={eligibilityStatus}
            onChange={(e) => setEligibilityStatus(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
          >
            <option value="all">All Eligibility States</option>
            <option value="eligible">Eligible</option>
            <option value="requires_admin_review">Requires Admin Review</option>
          </select>
          <div className="flex gap-2">
            <select
              value={collegeType}
              onChange={(e) => setCollegeType(e.target.value)}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white"
            >
              <option value="all">All Colleges</option>
              <option value="hiet">HIET Only</option>
              <option value="outside">Outside Only</option>
            </select>
            <button
              type="button"
              onClick={loadData}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-gray-400 uppercase text-[10px]">
                <th className="p-2.5">Team ID</th>
                <th className="p-2.5">Team / Leader</th>
                <th className="p-2.5">College</th>
                <th className="p-2.5 text-center">Reg</th>
                <th className="p-2.5 text-center">Conf</th>
                <th className="p-2.5 text-center">No</th>
                <th className="p-2.5">RSVP Status</th>
                <th className="p-2.5">Eligibility</th>
                <th className="p-2.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {registrations.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-6 text-center text-gray-400">
                    No event RSVP records matched ({totalMatched}).
                  </td>
                </tr>
              ) : (
                registrations.map((row) => (
                  <tr key={row._id} className="hover:bg-slate-800/40">
                    <td className="p-2.5 font-mono font-bold text-emerald-300">{row.teamId}</td>
                    <td className="p-2.5">
                      <div className="font-bold text-white">{row.teamName}</div>
                      <div className="text-[11px] text-gray-400">{row.leaderName}</div>
                    </td>
                    <td className="p-2.5 text-gray-300 max-w-[180px] truncate">{row.college}</td>
                    <td className="p-2.5 text-center font-bold">{row.registeredParticipantCount}</td>
                    <td className="p-2.5 text-center font-bold text-emerald-400">{row.confirmedParticipantCount}</td>
                    <td className="p-2.5 text-center font-bold text-red-400">{row.notAttendingCount}</td>
                    <td className="p-2.5 font-semibold text-white">{row.rsvpStatusLabel}</td>
                    <td className="p-2.5">
                      <span
                        className={
                          row.eligibilityStatus === 'requires_admin_review'
                            ? 'text-amber-400 font-bold'
                            : 'text-emerald-400'
                        }
                      >
                        {row.eligibilityStatus === 'requires_admin_review' ? 'Admin Review' : row.eligibilityStatus}
                      </span>
                    </td>
                    <td className="p-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => viewTeamRsvpDetail(row._id)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye size={12} /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Read-Only Team RSVP Details Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs p-4 flex items-center justify-center">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col">
            <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">
                {detailModal.registration?.teamId} &bull; {detailModal.registration?.teamName} (Read-Only)
              </h3>
              <button type="button" onClick={() => setDetailModal(null)} className="text-gray-400 hover:text-white cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 text-xs">
              <div className="text-emerald-300 font-bold">
                Status: {detailModal.rsvp?.displayStatus?.label || 'Not Initiated'}
              </div>
              {(detailModal.rsvp?.participantResponses || []).map((p) => (
                <div key={p.participantId} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex justify-between items-center gap-2">
                  <div>
                    <div className="font-bold text-white">{p.currentMemberSnapshot?.name}</div>
                    <div className="text-gray-400">
                      {p.participantRole} &bull; {p.currentMemberSnapshot?.email} &bull; {p.currentMemberSnapshot?.mobile}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                      p.attendanceStatus === 'will_attend'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : p.attendanceStatus === 'will_not_attend'
                          ? 'bg-red-500/20 text-red-300'
                          : 'bg-slate-800 text-gray-300'
                    }`}
                  >
                    {p.attendanceStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
