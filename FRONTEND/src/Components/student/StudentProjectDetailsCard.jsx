import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  Link2,
  Loader2,
  Lock,
  Save,
  Video,
  X,
} from 'lucide-react';
import { studentApi } from '../../utils/studentApi.js';
import {
  StoneInputField,
  StoneSelectField,
  StoneTextareaField,
} from '../registration/RegistrationFields.jsx';
import {
  PROJECT_DOMAINS,
  PROJECT_DETAILS_DEADLINE_DISPLAY,
  PROJECT_FORM_FIELDS,
  buildProjectDetailsPayload,
  projectDetailsToFormState,
  validateAllProjectFields,
  validateProjectField,
} from '../registration/projectDetailsHelper.js';

export default function StudentProjectDetailsCard({ registration, onUpdated }) {
  const saved = registration?.projectDetails || {};
  const hasSavedProject = Boolean(saved?.title && saved?.githubUrl);
  const canEdit = registration?.canEditProjectDetails !== false && registration?.status !== 'rejected';
  const deadlinePassed = Boolean(registration?.isProjectDetailsDeadlinePassed);

  const [isEditing, setIsEditing] = useState(!hasSavedProject && canEdit);
  const [form, setForm] = useState(() => projectDetailsToFormState(saved));
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(projectDetailsToFormState(registration?.projectDetails || {}));
    setTouched({});
    setErrors({});
    const currentlySaved = Boolean(registration?.projectDetails?.title && registration?.projectDetails?.githubUrl);
    const editableNow = registration?.canEditProjectDetails !== false && registration?.status !== 'rejected';
    setIsEditing(!currentlySaved && editableNow);
  }, [registration]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'projectDomain' && value !== 'Other') {
        next.customProjectDomain = '';
      }
      setErrors((errPrev) => ({
        ...errPrev,
        [name]: validateProjectField(name, value, next),
        ...(name === 'projectDomain' && value !== 'Other' ? { customProjectDomain: '' } : {}),
      }));
      return next;
    });
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateProjectField(name, value, form),
    }));
  };

  const handleCancelEdit = () => {
    setForm(projectDetailsToFormState(saved));
    setTouched({});
    setErrors({});
    setIsEditing(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canEdit) {
      toast.error('Editing window closed on 20 Feb 2027.');
      return;
    }

    const { isValid, errors: validationErrors } = validateAllProjectFields(form);
    const allTouched = {};
    PROJECT_FORM_FIELDS.forEach((f) => {
      allTouched[f] = true;
    });
    setTouched(allTouched);
    setErrors(validationErrors);

    if (!isValid) {
      toast.error('Please fix the highlighted project detail fields.');
      return;
    }

    setSaving(true);
    try {
      const res = await studentApi.patch(
        `/api/student/registrations/${registration._id}/project`,
        buildProjectDetailsPayload(form)
      );
      toast.success(res.data?.msg || 'Project Exhibition details saved successfully.');
      setIsEditing(false);
      if (typeof onUpdated === 'function') {
        onUpdated();
      }
    } catch (err) {
      const msg = err.response?.data?.msg || 'Failed to save Project Exhibition details.';
      const errField = err.response?.data?.field;
      if (errField) {
        setErrors((prev) => ({ ...prev, [errField]: msg }));
        setTouched((prev) => ({ ...prev, [errField]: true }));
      }
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const deadlineText = registration?.projectDetailsDeadline
    ? `${new Date(registration.projectDetailsDeadline).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
      })}, 11:59 PM IST (Before 20 Feb 2027)`
    : PROJECT_DETAILS_DEADLINE_DISPLAY;

  return (
    <div className="bg-white border border-[#223668]/15 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#c88c32]">
            <Code2 size={14} />
            <span>Project Exhibition Submission</span>
          </div>
          <h3 className="text-lg font-extrabold text-[#223668] mt-0.5">
            Project Details &amp; Repository Links
          </h3>
          <p className="text-xs text-[#64748b] mt-0.5 flex items-center gap-1.5 flex-wrap">
            <Clock size={12} className="text-[#176b9b] shrink-0" />
            <span>Edit window: <strong className="text-[#223668]">{deadlineText}</strong></span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasSavedProject ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border bg-emerald-50 text-emerald-700 border-emerald-200">
              <CheckCircle2 size={12} /> Submitted
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border bg-amber-50 text-amber-800 border-amber-200">
              <AlertCircle size={12} /> Pending Submission
            </span>
          )}

          {!isEditing && canEdit && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#223668] hover:bg-[#16254b] text-white text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              <Edit3 size={13} />
              <span>{hasSavedProject ? 'Edit Details' : 'Add Details'}</span>
            </button>
          )}
        </div>
      </div>

      {!canEdit && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <Lock size={16} className="text-amber-700 shrink-0 mt-0.5" />
          <span>
            {registration?.status === 'rejected'
              ? 'This registration is rejected and cannot be modified.'
              : deadlinePassed
              ? 'Project details editing closed on 20 Feb 2027. Contact the fest administrator if an urgent change is required.'
              : 'Project details are currently locked for editing.'}
          </span>
        </div>
      )}

      {isEditing && canEdit ? (
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <StoneInputField
              label="Title of Project *"
              icon={Code2}
              name="projectTitle"
              type="text"
              maxLength={150}
              placeholder="e.g., Smart Campus Energy Optimizer"
              value={form.projectTitle}
              onChange={handleFieldChange}
              onBlur={handleBlur}
              touched={touched.projectTitle}
              error={errors.projectTitle}
            />

            <StoneSelectField
              label="Project Domain *"
              icon={Cpu}
              name="projectDomain"
              value={form.projectDomain}
              onChange={handleFieldChange}
              onBlur={handleBlur}
              touched={touched.projectDomain}
              error={errors.projectDomain}
            >
              <option value="">-- Select Domain --</option>
              {PROJECT_DOMAINS.map((domainName) => (
                <option key={domainName} value={domainName}>
                  {domainName}
                </option>
              ))}
              <option value="Other">Other (Type Manually)</option>
            </StoneSelectField>

            {form.projectDomain === 'Other' && (
              <StoneInputField
                label="Specify Custom Domain *"
                icon={Cpu}
                name="customProjectDomain"
                type="text"
                maxLength={100}
                placeholder="e.g., IoT & Embedded Systems / Blockchain"
                value={form.customProjectDomain}
                onChange={handleFieldChange}
                onBlur={handleBlur}
                touched={touched.customProjectDomain}
                error={errors.customProjectDomain}
                className="sm:col-span-2"
              />
            )}

            <StoneTextareaField
              label="Description of Project *"
              icon={FileText}
              name="projectDescription"
              rows={4}
              maxLength={2000}
              placeholder="Explain the problem statement, tech stack, key features, and real-world impact (15 - 2000 characters)..."
              value={form.projectDescription}
              onChange={handleFieldChange}
              onBlur={handleBlur}
              touched={touched.projectDescription}
              error={errors.projectDescription}
              labelRight={
                <span className="text-[10px] font-mono text-[#64748b]">
                  {(form.projectDescription || '').trim().length}/2000
                </span>
              }
              className="sm:col-span-2"
            />

            <StoneInputField
              label="GitHub Repository URL *"
              icon={Link2}
              name="projectGithubUrl"
              type="url"
              maxLength={500}
              placeholder="https://github.com/username/project-repo"
              value={form.projectGithubUrl}
              onChange={handleFieldChange}
              onBlur={handleBlur}
              touched={touched.projectGithubUrl}
              error={errors.projectGithubUrl}
              className="sm:col-span-2"
            />

            <StoneInputField
              label="Live URL (Optional)"
              icon={Globe}
              name="projectLiveUrl"
              type="url"
              maxLength={500}
              placeholder="https://your-live-project-demo.vercel.app"
              value={form.projectLiveUrl}
              onChange={handleFieldChange}
              onBlur={handleBlur}
              touched={touched.projectLiveUrl}
              error={errors.projectLiveUrl}
            />

            <StoneInputField
              label="Project PPT or Demo Video URL (Optional)"
              icon={Video}
              name="projectPptOrDemoUrl"
              type="url"
              maxLength={500}
              placeholder="https://drive.google.com/... or https://youtu.be/..."
              value={form.projectPptOrDemoUrl}
              onChange={handleFieldChange}
              onBlur={handleBlur}
              touched={touched.projectPptOrDemoUrl}
              error={errors.projectPptOrDemoUrl}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#223668]/10">
            {hasSavedProject && (
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#223668]/25 text-[#223668] hover:bg-[#f5f6fa] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                <X size={14} /> Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#006064] hover:bg-[#004d50] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{saving ? 'Saving...' : hasSavedProject ? 'Update Project Details' : 'Save Project Details'}</span>
            </button>
          </div>
        </form>
      ) : hasSavedProject ? (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#f5f6fa] border border-[#223668]/12">
              <span className="text-[10px] font-bold uppercase text-[#64748b] block">Project Title</span>
              <span className="font-bold text-[#223668] text-sm mt-0.5 block">{saved.title}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f5f6fa] border border-[#223668]/12">
              <span className="text-[10px] font-bold uppercase text-[#64748b] block">Domain</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#223668]/10 text-[#223668] font-bold text-xs mt-1">
                {saved.domain}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 text-xs">
            <span className="text-[10px] font-bold uppercase text-[#64748b] block mb-1">Description</span>
            <p className="text-[#0d0d0d] leading-relaxed whitespace-pre-line">{saved.description}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <a
              href={saved.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-xl bg-[#f5f6fa] hover:bg-[#edf0f8] border border-[#223668]/15 flex items-center justify-between gap-2 text-[#223668] font-semibold transition-colors"
            >
              <span className="truncate inline-flex items-center gap-1.5">
                <Link2 size={14} className="text-[#c88c32] shrink-0" />
                <span className="truncate">GitHub Repository</span>
              </span>
              <ExternalLink size={13} className="shrink-0 text-[#176b9b]" />
            </a>

            {saved.liveUrl ? (
              <a
                href={saved.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-[#f5f6fa] hover:bg-[#edf0f8] border border-[#223668]/15 flex items-center justify-between gap-2 text-[#223668] font-semibold transition-colors"
              >
                <span className="truncate inline-flex items-center gap-1.5">
                  <Globe size={14} className="text-[#176b9b] shrink-0" />
                  <span className="truncate">Live Demo URL</span>
                </span>
                <ExternalLink size={13} className="shrink-0 text-[#176b9b]" />
              </a>
            ) : (
              <div className="p-3 rounded-xl bg-[#f5f6fa]/60 border border-[#223668]/10 text-[#64748b] flex items-center gap-1.5">
                <Globe size={14} className="shrink-0" />
                <span>Live URL: Not provided</span>
              </div>
            )}

            {saved.pptOrDemoUrl ? (
              <a
                href={saved.pptOrDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl bg-[#f5f6fa] hover:bg-[#edf0f8] border border-[#223668]/15 flex items-center justify-between gap-2 text-[#223668] font-semibold transition-colors"
              >
                <span className="truncate inline-flex items-center gap-1.5">
                  <Video size={14} className="text-[#006064] shrink-0" />
                  <span className="truncate">PPT / Demo Video</span>
                </span>
                <ExternalLink size={13} className="shrink-0 text-[#176b9b]" />
              </a>
            ) : (
              <div className="p-3 rounded-xl bg-[#f5f6fa]/60 border border-[#223668]/10 text-[#64748b] flex items-center gap-1.5">
                <Video size={14} className="shrink-0" />
                <span>PPT / Demo: Not provided</span>
              </div>
            )}
          </div>

          {saved.updatedAt && (
            <p className="text-[11px] text-[#64748b]">
              Last updated: {new Date(saved.updatedAt).toLocaleString('en-IN')}
            </p>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/12 text-xs text-[#475569]">
          No project details have been submitted for this team yet.
        </div>
      )}
    </div>
  );
}
