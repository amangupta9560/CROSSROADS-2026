import { useRef, useState } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Building,
  Camera,
  Edit3,
  GraduationCap,
  History,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
  Trash2,
  User,
  Users,
  X
} from 'lucide-react';
import { COLLEGES, COURSES, YEARS } from '../registration/registrationData.js';
import { resolveCollegeFormState, studentApi } from '../../utils/studentApi.js';
import { prepareImageForUpload } from '../../utils/imageUpload.js';

export default function StudentTeamManagement({
  registration,
  modificationLogs = [],
  onUpdated
}) {
  const [editingMember, setEditingMember] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    mobile: '',
    college: '',
    customCollege: '',
    course: '',
    year: ''
  });
  const [editSaving, setEditSaving] = useState(false);

  const [removingMember, setRemovingMember] = useState(null);
  const [removeLoading, setRemoveLoading] = useState(false);

  const [uploadingPhotoKey, setUploadingPhotoKey] = useState('');
  const [photoTargetMember, setPhotoTargetMember] = useState(null);
  const memberPhotoInputRef = useRef(null);

  if (!registration) return null;

  const {
    _id: registrationId,
    teamId,
    eventName,
    isSolo,
    minSize = 1,
    maxSize = 4,
    teamSize = 1,
    members = [],
    canModifyMembers,
    lockReason
  } = registration;

  const openEditModal = (member) => {
    const colState = resolveCollegeFormState(member.college || registration.college || '');
    setEditForm({
      name: member.name || '',
      email: member.email || '',
      mobile: member.mobile || '',
      college: colState.college,
      customCollege: colState.customCollege,
      course: member.course || registration.course || '',
      year: member.year || registration.year || ''
    });
    setEditingMember(member);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingMember) return;
    if (editForm.college === 'OTHER' && !editForm.customCollege.trim()) {
      toast.error('Please specify the institution name when selecting OTHER.');
      return;
    }

    setEditSaving(true);
    try {
      const payload = {
        name: editForm.name.trim(),
        email: editForm.email.trim().toLowerCase(),
        mobile: editForm.mobile.replace(/\D/g, '').slice(0, 10),
        college: editForm.college,
        customCollege: editForm.customCollege.trim(),
        course: editForm.course,
        year: editForm.year
      };
      const memberIdentifier = editingMember.memberId || editingMember._id;
      const res = await studentApi.patch(
        `/api/student/registrations/${registrationId}/members/${memberIdentifier}`,
        payload
      );
      toast.success(res.data?.msg || 'Team member details updated.');
      setEditingMember(null);
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Unable to update team member.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removingMember) return;
    setRemoveLoading(true);
    try {
      const memberIdentifier = removingMember.memberId || removingMember._id;
      const res = await studentApi.delete(
        `/api/student/registrations/${registrationId}/members/${memberIdentifier}`
      );
      toast.success(res.data?.msg || 'Team member removed.');
      setRemovingMember(null);
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.msg || 'Unable to remove team member.');
    } finally {
      setRemoveLoading(false);
    }
  };

  const wouldViolateMinSize = teamSize - 1 < minSize;
  const isRejectedTeam = registration.status === 'rejected';

  const triggerMemberPhotoPick = (member) => {
    if (!member || isRejectedTeam || uploadingPhotoKey) return;
    setPhotoTargetMember(member);
    memberPhotoInputRef.current?.click();
  };

  const handleMemberPhotoFileChange = async (e) => {
    const rawFile = e.target.files?.[0];
    e.target.value = '';
    const target = photoTargetMember;
    if (!rawFile || !target) return;

    const memberIdentifier = target.memberId || target._id;
    setUploadingPhotoKey(memberIdentifier);
    try {
      const prepared = await prepareImageForUpload(rawFile);
      const body = new FormData();
      body.append('photo', prepared);
      const res = await studentApi.post(
        `/api/student/registrations/${registrationId}/members/${memberIdentifier}/photo`,
        body,
        { timeout: 30000 }
      );
      const nextPhoto = res.data?.photo || '';
      if (editingMember && (editingMember.memberId || editingMember._id) === memberIdentifier) {
        setEditingMember((prev) => (prev ? { ...prev, photo: nextPhoto } : prev));
      }
      toast.success(res.data?.msg || `Profile photo updated for ${target.name}.`);
      onUpdated?.();
    } catch (err) {
      toast.error(err.response?.data?.msg || err.message || 'Unable to update member photo.');
    } finally {
      setUploadingPhotoKey('');
    }
  };

  return (
    <div className="space-y-5">
      <input
        ref={memberPhotoInputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={handleMemberPhotoFileChange}
        className="sr-only"
      />
      {/* Header Card */}
      <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#c88c32]">
              Team Management • {teamId}
            </span>
            <h2 className="text-xl font-extrabold text-[#223668] mt-0.5">
              Registered Team Members ({members.length} Member{members.length === 1 ? '' : 's'})
            </h2>
            <p className="text-xs text-[#64748b] mt-1">
              {eventName} &bull; Allowed Size: {minSize} – {maxSize} participant(s) (including Leader). Team leaders cannot add new members beyond registered size.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border self-start ${
              canModifyMembers
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {canModifyMembers ? <Users size={14} /> : <Lock size={14} />}
            <span>{canModifyMembers ? 'Modifications Open' : 'Editing Locked'}</span>
          </span>
        </div>

        {!canModifyMembers && lockReason && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert size={16} className="shrink-0 text-amber-700 mt-0.5" />
            <span>{lockReason}</span>
          </div>
        )}

        {isSolo ? (
          <div className="p-6 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 text-center space-y-2">
            <User size={28} className="mx-auto text-[#223668]" />
            <h3 className="font-bold text-[#223668]">Solo / Individual Event</h3>
            <p className="text-xs text-[#64748b] max-w-md mx-auto">
              You are registered as a Solo Participant for {eventName}. Team member management is hidden for individual events.
            </p>
          </div>
        ) : members.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 text-center space-y-1.5">
            <Users size={26} className="mx-auto text-[#64748b]" />
            <h3 className="font-bold text-[#223668] text-sm">No Additional Team Members</h3>
            <p className="text-xs text-[#64748b]">
              Only the Team Leader is registered under this squad. Adding extra members is not permitted.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {members.map((member, idx) => (
              <div
                key={member.memberId || idx}
                className="rounded-xl bg-[#f5f6fa] border border-[#223668]/15 p-4 flex flex-col justify-between gap-4 hover:border-[#223668]/35 transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#223668]/12">
                    <span className="inline-flex items-center gap-2.5 font-bold text-sm text-[#223668] min-w-0">
                      {member.photo ? (
                        <a
                          href={member.photo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0"
                          title="View full member photo"
                        >
                          <img
                            src={member.photo}
                            alt={member.name}
                            className="w-11 h-11 rounded-xl object-cover border-2 border-[#c88c32]/60 shrink-0 bg-white"
                          />
                        </a>
                      ) : (
                        <span className="w-11 h-11 rounded-xl bg-[#223668] text-white text-xs font-mono flex items-center justify-center shrink-0">
                          #{idx + 2}
                        </span>
                      )}
                      <span className="truncate">{member.name}</span>
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-white border border-[#223668]/15 text-[#176b9b] shrink-0">
                      Member
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-[#334155]">
                    <div className="flex items-center gap-2">
                      <Mail size={13} className="text-[#c88c32] shrink-0" />
                      <span className="truncate font-mono">{member.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone size={13} className="text-[#c88c32] shrink-0" />
                      <span className="font-mono">{member.mobile || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building size={13} className="text-[#c88c32] shrink-0" />
                      <span className="truncate">{member.college || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <GraduationCap size={13} className="text-[#c88c32] shrink-0" />
                      <span>
                        {member.course || '—'} &bull; {member.year || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#223668]/10">
                  <button
                    type="button"
                    disabled={isRejectedTeam || uploadingPhotoKey === (member.memberId || member._id)}
                    onClick={() => triggerMemberPhotoPick(member)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white text-xs font-bold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {uploadingPhotoKey === (member.memberId || member._id) ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Camera size={13} />
                    )}
                    <span>{member.photo ? 'Change Photo' : 'Upload Photo'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canModifyMembers}
                    onClick={() => openEditModal(member)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#223668] hover:bg-[#16254b] text-white text-xs font-bold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Edit3 size={13} />
                    <span>Edit Details</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canModifyMembers || wouldViolateMinSize}
                    title={
                      wouldViolateMinSize
                        ? `Cannot remove: minimum ${minSize} participant(s) required for ${eventName}`
                        : 'Remove Member'
                    }
                    onClick={() => setRemovingMember(member)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Trash2 size={13} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Audit Modification History */}
      {modificationLogs.length > 0 && (
        <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm">
          <h3 className="text-sm font-extrabold text-[#223668] uppercase tracking-wider flex items-center gap-2 mb-3">
            <History size={16} className="text-[#c88c32]" />
            Team Modification Audit History
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {modificationLogs.map((log, i) => (
              <div
                key={log._id || i}
                className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <span className="font-bold text-[#223668] uppercase tracking-wide text-[11px]">
                    {String(log.modificationType || '').replace(/_/g, ' ')}
                  </span>
                  <p className="text-[#475569]">
                    {log.previousData?.name && `Prev: ${log.previousData.name} (${log.previousData.email})`}
                    {log.previousData?.name && log.updatedData?.name ? ' → ' : ''}
                    {log.updatedData?.name && `New: ${log.updatedData.name} (${log.updatedData.email})`}
                    {!log.previousData?.name && !log.updatedData?.name && log.modificationReason}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#64748b] shrink-0">
                  {new Date(log.modifiedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      <AnimatePresence>
        {editingMember && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0f172a]/70 backdrop-blur-xs p-4 flex items-center justify-center"
          >
            <Motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white rounded-2xl border border-[#223668]/20 shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
            >
              <div className="px-5 py-4 bg-[#223668] text-white flex items-center justify-between">
                <h3 className="font-bold text-sm uppercase tracking-wider">Edit Team Member Details</h3>
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="p-1 rounded hover:bg-white/15 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleSaveEdit} className="p-5 space-y-3.5 overflow-y-auto">
                <div className="p-3 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {editingMember.photo ? (
                      <img
                        src={editingMember.photo}
                        alt={editingMember.name}
                        className="w-12 h-12 rounded-xl object-cover border border-[#c88c32]/60 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#223668]/10 text-[#223668] font-bold flex items-center justify-center shrink-0">
                        {String(editingMember.name || 'M').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#223668] truncate">Member Profile Photo</div>
                      <div className="text-[11px] text-[#64748b] truncate">
                        {editingMember.photo ? 'Auto-cropped & compressed via Cloudinary' : 'No photo uploaded yet'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isRejectedTeam || uploadingPhotoKey === (editingMember.memberId || editingMember._id)}
                    onClick={() => triggerMemberPhotoPick(editingMember)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {uploadingPhotoKey === (editingMember.memberId || editingMember._id) ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Camera size={13} />
                    )}
                    <span>{editingMember.photo ? 'Change Photo' : 'Upload Photo'}</span>
                  </button>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] focus:border-[#223668] outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={editForm.email}
                      onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] focus:border-[#223668] outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={editForm.mobile}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) }))
                      }
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] focus:border-[#223668] outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">College / Institution *</label>
                  <select
                    required
                    value={editForm.college}
                    onChange={(e) => setEditForm((p) => ({ ...p, college: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] bg-white focus:border-[#223668] outline-none"
                  >
                    <option value="">Select College</option>
                    {COLLEGES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                {editForm.college === 'OTHER' && (
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">
                      Specify College / Institute Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.customCollege}
                      onChange={(e) => setEditForm((p) => ({ ...p, customCollege: e.target.value }))}
                      placeholder="Full name of College / University"
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] focus:border-[#223668] outline-none"
                    />
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">Course *</label>
                    <select
                      required
                      value={editForm.course}
                      onChange={(e) => setEditForm((p) => ({ ...p, course: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] bg-white focus:border-[#223668] outline-none"
                    >
                      <option value="">Select Course</option>
                      {COURSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold uppercase text-[#223668] block mb-1">Year *</label>
                    <select
                      required
                      value={editForm.year}
                      onChange={(e) => setEditForm((p) => ({ ...p, year: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#9e9e9e] text-sm text-[#223668] bg-white focus:border-[#223668] outline-none"
                    >
                      <option value="">Select Year</option>
                      {YEARS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-[#223668]/10">
                  <button
                    type="button"
                    onClick={() => setEditingMember(null)}
                    className="px-4 py-2 rounded-lg border border-[#223668]/20 text-xs font-bold text-[#64748b] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="px-5 py-2 rounded-lg bg-[#223668] hover:bg-[#16254b] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {editSaving ? <Loader2 size={14} className="animate-spin" /> : null}
                    <span>Save Member Details</span>
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* Permanent Removal Confirmation Modal */}
      <AnimatePresence>
        {removingMember && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0f172a]/70 backdrop-blur-xs p-4 flex items-center justify-center"
          >
            <Motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white rounded-2xl border border-red-200 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-[#223668] text-base">Remove Team Member Permanently?</h3>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                    You are about to remove <strong>{removingMember.name}</strong> ({removingMember.email}) from <strong>{teamId}</strong>.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed font-medium">
                Warning: Removed members <strong>cannot be restored or re-added directly by the team leader</strong>, and this action is recorded permanently in the audit log.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRemovingMember(null)}
                  className="px-4 py-2 rounded-lg border border-[#223668]/20 text-xs font-bold text-[#64748b] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={removeLoading}
                  onClick={handleConfirmRemove}
                  className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {removeLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  <span>Confirm Permanent Removal</span>
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
