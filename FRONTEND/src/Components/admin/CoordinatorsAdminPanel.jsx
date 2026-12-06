import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  KeyRound,
  Lock,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X
} from 'lucide-react';

export default function CoordinatorsAdminPanel({
  eventDisplayNames = {},
  getEventDisplay,
  getAuthHeaders
}) {
  const [coordinators, setCoordinators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEvent, setFilterEvent] = useState('all');

  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    eventIds: []
  });

  const [editingCoord, setEditingCoord] = useState(null);
  const [editEventIds, setEditEventIds] = useState([]);
  const [editName, setEditName] = useState('');

  const [resetModalCoord, setResetModalCoord] = useState(null);
  const [resetPasswordInput, setResetPasswordInput] = useState('');

  const backendUrl = (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/+$/, '');
  const eventEntries = useMemo(() => Object.entries(eventDisplayNames), [eventDisplayNames]);
  const getAuthHeadersRef = useRef(getAuthHeaders);
  useEffect(() => {
    getAuthHeadersRef.current = getAuthHeaders;
  }, [getAuthHeaders]);

  const fetchCoordinators = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${backendUrl}/api/admin/coordinators`, getAuthHeadersRef.current());
      setCoordinators(res.data?.coordinators || []);
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to load coordinators');
    } finally {
      setLoading(false);
    }
  }, [backendUrl]);

  useEffect(() => {
    fetchCoordinators();
  }, [fetchCoordinators]);

  const toggleCreateEvent = (evId) => {
    setCreateForm((prev) => ({
      ...prev,
      eventIds: prev.eventIds.includes(evId)
        ? prev.eventIds.filter((id) => id !== evId)
        : [...prev.eventIds, evId]
    }));
  };

  const handleCreateCoordinator = async (e) => {
    e.preventDefault();
    if (!createForm.name.trim() || !createForm.email.trim() || createForm.password.length < 6) {
      toast.error('Enter name, valid email, and initial password (min 6 chars)');
      return;
    }

    try {
      setSaving(true);
      const res = await axios.post(
        `${backendUrl}/api/admin/coordinators`,
        {
          name: createForm.name.trim(),
          email: createForm.email.trim(),
          password: createForm.password,
          eventIds: createForm.eventIds
        },
        getAuthHeaders()
      );
      toast.success(res.data?.msg || 'Coordinator created');
      setCreateForm({ name: '', email: '', password: '', eventIds: [] });
      fetchCoordinators();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to create coordinator');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (coord) => {
    setEditingCoord(coord);
    setEditName(coord.name || '');
    setEditEventIds(Array.isArray(coord.eventIds) ? [...coord.eventIds] : []);
  };

  const toggleEditEvent = (evId) => {
    setEditEventIds((prev) =>
      prev.includes(evId) ? prev.filter((id) => id !== evId) : [...prev, evId]
    );
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingCoord) return;
    try {
      setSaving(true);
      const res = await axios.put(
        `${backendUrl}/api/admin/coordinators/${editingCoord._id}`,
        {
          name: editName.trim(),
          eventIds: editEventIds
        },
        getAuthHeaders()
      );
      toast.success(res.data?.msg || 'Coordinator assignments saved');
      setEditingCoord(null);
      fetchCoordinators();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to save assignments');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (coord) => {
    const nextState = !coord.isActive;
    try {
      setSaving(true);
      const res = await axios.put(
        `${backendUrl}/api/admin/coordinators/${coord._id}`,
        { isActive: nextState },
        getAuthHeaders()
      );
      toast.success(res.data?.msg || `Coordinator ${nextState ? 'activated' : 'deactivated'}`);
      fetchCoordinators();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Failed to toggle coordinator status');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetModalCoord || resetPasswordInput.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    try {
      setSaving(true);
      const res = await axios.post(
        `${backendUrl}/api/admin/coordinators/${resetModalCoord._id}/reset-password`,
        { newPassword: resetPasswordInput },
        getAuthHeaders()
      );
      toast.success(res.data?.msg || 'Password reset');
      setResetModalCoord(null);
      setResetPasswordInput('');
      fetchCoordinators();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Password reset failed');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLoginUrl = () => {
    const url = `${window.location.origin}/coordinator/login`;
    navigator.clipboard.writeText(url);
    toast.success(`Copied Coordinator Portal URL: ${url}`);
  };

  const filteredCoordinators = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return coordinators.filter((c) => {
      if (filterEvent === 'unassigned' && (c.eventIds || []).length > 0) return false;
      if (filterEvent !== 'all' && filterEvent !== 'unassigned' && !(c.eventIds || []).includes(filterEvent)) {
        return false;
      }
      if (!q) return true;
      const evNames = (c.eventIds || []).map((id) => getEventDisplay(id).toLowerCase()).join(' ');
      return (
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        evNames.includes(q)
      );
    });
  }, [coordinators, filterEvent, searchTerm, getEventDisplay]);

  const activeCount = coordinators.filter((c) => c.isActive).length;
  const assignedCount = coordinators.filter((c) => (c.eventIds || []).length > 0).length;

  return (
    <div className="space-y-8">
      {/* Header & Portal Link Banner */}
      <div className="bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-2">
            <ShieldCheck size={14} />
            <span>Read-Only Event Coordinators</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Event Coordinator Accounts & Assignments
          </h2>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Assign coordinators to one or more competitions. Each coordinator only sees & exports their assigned event(s).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyLoginUrl}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-gray-200 transition cursor-pointer"
          >
            <Copy size={14} className="text-indigo-400" />
            <span>Copy Coordinator Login URL</span>
          </button>
          <a
            href="/coordinator/login"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-xs font-semibold text-indigo-300 transition"
          >
            <ExternalLink size={14} />
            <span>Open Portal</span>
          </a>
          <button
            type="button"
            onClick={fetchCoordinators}
            disabled={loading}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-gray-300 transition cursor-pointer"
            title="Refresh Coordinators"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">Total Coordinators</div>
          <div className="text-3xl font-extrabold text-white mt-1">{coordinators.length}</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Active Accounts</div>
          <div className="text-3xl font-extrabold text-white mt-1">{activeCount}</div>
        </div>
        <div className="bg-slate-900/75 border border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-400">Assigned to Events</div>
          <div className="text-3xl font-extrabold text-white mt-1">{assignedCount}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Create Coordinator Card */}
        <form
          onSubmit={handleCreateCoordinator}
          className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Plus size={18} className="text-emerald-400" />
            <h3 className="text-lg font-bold text-white">Create Coordinator Account</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase mb-1.5">Full Name *</label>
            <input
              type="text"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder="e.g. Dr. Rahul Verma"
              className="w-full px-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase mb-1.5">Email Address *</label>
            <input
              type="email"
              required
              value={createForm.email}
              onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
              placeholder="coordinator@hietgroup.org"
              className="w-full px-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase mb-1.5">
              Dashboard Password (Fixed by Admin) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              placeholder="Min 6 characters"
              className="w-full px-3.5 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase mb-2">
              Assign Events ({createForm.eventIds.length} selected)
            </label>
            <div className="max-h-56 overflow-y-auto grid grid-cols-1 gap-1.5 pr-1">
              {eventEntries.map(([evId, evLabel]) => {
                const checked = createForm.eventIds.includes(evId);
                return (
                  <button
                    key={evId}
                    type="button"
                    onClick={() => toggleCreateEvent(evId)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border text-left transition cursor-pointer ${
                      checked
                        ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                        : 'bg-slate-800/50 border-slate-700/80 text-gray-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate pr-2">{evLabel}</span>
                    {checked && <Check size={14} className="text-indigo-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-bold text-sm shadow-lg transition cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Create Coordinator'}
          </button>
        </form>

        {/* Coordinators List */}
        <div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-3 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search coordinator name, email, or event..."
                className="w-full pl-9 pr-3 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <select
              value={filterEvent}
              onChange={(e) => setFilterEvent(e.target.value)}
              className="px-3.5 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Assigned Events</option>
              <option value="unassigned">Unassigned Only</option>
              {eventEntries.map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-400 text-sm">Loading coordinator accounts...</div>
          ) : filteredCoordinators.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm border border-dashed border-slate-700 rounded-xl">
              No coordinator accounts match the current filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCoordinators.map((coord) => {
                const evIds = Array.isArray(coord.eventIds) ? coord.eventIds : [];
                return (
                  <div
                    key={coord._id}
                    className={`p-4 rounded-xl border transition ${
                      coord.isActive
                        ? 'bg-slate-800/50 border-slate-700/90'
                        : 'bg-red-950/20 border-red-900/40 opacity-80'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-white text-sm sm:text-base">{coord.name}</h4>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              coord.isActive
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-red-500/15 text-red-300 border border-red-500/30'
                            }`}
                          >
                            {coord.isActive ? 'Active' : 'Deactivated'}
                          </span>
                          {coord.mustChangePassword && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              Pending 1st Login Change
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-gray-400 mt-0.5 break-all">{coord.email}</div>

                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {evIds.length > 0 ? (
                            evIds.map((id) => (
                              <span
                                key={id}
                                className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
                              >
                                {getEventDisplay(id)}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-amber-400 font-medium">
                              No events assigned (dashboard access blocked)
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(coord)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-indigo-600/20 border border-slate-700 hover:border-indigo-500/50 text-xs font-semibold text-indigo-300 transition cursor-pointer"
                        >
                          <Edit3 size={13} />
                          <span>Assign Events</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetModalCoord(coord);
                            setResetPasswordInput('');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-amber-600/20 border border-slate-700 hover:border-amber-500/50 text-xs font-semibold text-amber-300 transition cursor-pointer"
                        >
                          <KeyRound size={13} />
                          <span>Reset Pass</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleActive(coord)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                            coord.isActive
                              ? 'bg-red-950/40 hover:bg-red-900/50 border-red-800/40 text-red-300'
                              : 'bg-emerald-950/40 hover:bg-emerald-900/50 border-emerald-700/40 text-emerald-300'
                          }`}
                        >
                          <Power size={13} />
                          <span>{coord.isActive ? 'Deactivate' : 'Activate'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Edit Assignments Modal */}
      {editingCoord && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEdit}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Users size={18} className="text-indigo-400" />
                  <span>Manage Coordinator Assignments</span>
                </h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{editingCoord.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCoord(null)}
                className="p-1.5 text-gray-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase mb-1.5">Coordinator Name</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-gray-300 uppercase">
                  Assigned Events ({editEventIds.length})
                </label>
                <button
                  type="button"
                  onClick={() => setEditEventIds([])}
                  className="text-[11px] text-amber-400 hover:underline cursor-pointer"
                >
                  Clear All Assignments
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                {eventEntries.map(([id, name]) => {
                  const selected = editEventIds.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleEditEvent(id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold text-left transition cursor-pointer ${
                        selected
                          ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                          : 'bg-slate-800/60 border-slate-700 text-gray-300 hover:bg-slate-800'
                      }`}
                    >
                      <span>{name}</span>
                      {selected && <Check size={14} className="text-indigo-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingCoord(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-gray-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Assignments'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetModalCoord && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={handleResetPassword}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Lock size={18} className="text-amber-400" />
                <span>Update Coordinator Password</span>
              </h3>
              <button
                type="button"
                onClick={() => setResetModalCoord(null)}
                className="p-1.5 text-gray-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-gray-400">
              Set a new dashboard password for <strong className="text-white">{resetModalCoord.name}</strong> ({resetModalCoord.email}). They will sign in directly using this Admin-set password.
            </p>
            <input
              type="password"
              required
              minLength={6}
              value={resetPasswordInput}
              onChange={(e) => setResetPasswordInput(e.target.value)}
              placeholder="Enter new dashboard password (min 6 chars)"
              className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
            />
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setResetModalCoord(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-gray-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
