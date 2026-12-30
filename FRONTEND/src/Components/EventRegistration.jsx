import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Binary,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  KeyRound,
  Link2,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Target,
  Trophy,
  User,
  Users,
  Video,
  X,
} from 'lucide-react';
import './home/lostCivilization.css';
import SeoHead from './common/SeoHead.jsx';
import SchedulePosterActions from './common/SchedulePosterActions.jsx';
import Breadcrumbs from './common/Breadcrumbs.jsx';
import FloatingParticles from './home/FloatingParticles.jsx';
import { CornerFiligree } from './home/OrnamentDivider.jsx';
import {
  ShinyText,
  SpecularButton,
  SplitText,
} from './home/ReactBitsMotion.jsx';
import {
  ROUTE_PATHS,
  SITE_URL,
  buildBreadcrumbJsonLd,
} from '../config/siteConfig.js';
import {
  ALL_EVENTS,
  BRANCHES,
  COLLEGES,
  COURSES,
  LS_KEY,
  STEPS,
  YEARS,
} from './registration/registrationData.js';
import {
  StoneInputField,
  StonePhotoUploadField,
  StoneSelectField,
  StoneTextareaField,
  TempleProgressBar,
} from './registration/RegistrationFields.jsx';
import {
  PROJECT_DOMAINS,
  PROJECT_EXHIBITION_EVENT,
  PROJECT_FORM_FIELDS,
  buildProjectDetailsPayload,
  validateProjectField,
} from './registration/projectDetailsHelper.js';
import { prepareImageForUpload } from '../utils/imageUpload.js';
import {
  RegistrationSuccessModal,
  RulesModal,
} from './registration/RegistrationModals.jsx';

const RegistrationVaultBackdrop = lazy(() =>
  import('./registration/RegistrationVaultBackdrop.jsx')
);

const SETTINGS_CACHE_KEY = 'cr2027_settings_cache';
const PENDING_ISSUE_KEY = 'cr2027_pending_issue';

const DEFAULT_FORM_STATE = {
  teamName: '',
  leaderName: '',
  leaderEmail: '',
  leaderEmailVerificationToken: '',
  leaderVerifiedEmail: '',
  leaderMobile: '',
  leaderWhatsapp: '',
  leaderPhoto: '',
  leaderPhotoPublicId: '',
  leaderPhotoDeleteToken: '',
  college: '',
  customCollege: '',
  course: '',
  branch: '',
  year: '',
  event: '',
  teamSize: '1',
  members: [],
  projectTitle: '',
  projectDescription: '',
  projectDomain: '',
  customProjectDomain: '',
  projectGithubUrl: '',
  projectLiveUrl: '',
  projectPptOrDemoUrl: '',
};

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function checkWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (c.getContext('webgl2') || c.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function resizeMembersList(
  targetSize,
  prevMembers = [],
  defaultCourse = '',
  defaultBranch = '',
  defaultYear = ''
) {
  const requiredAdditional = Math.max(0, targetSize - 1);
  const updated = [...prevMembers];
  while (updated.length < requiredAdditional) {
    updated.push({
      name: '',
      email: '',
      mobile: '',
      course: defaultCourse,
      branch: defaultBranch,
      year: defaultYear,
      photo: '',
      photoPublicId: '',
      photoDeleteToken: '',
    });
  }
  return updated.slice(0, requiredAdditional);
}

function loadSavedDraft(urlEvent) {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Support both new envelope { formData, step, sameAsCalling, savedAt } & legacy direct object
      const savedForm = parsed.formData || parsed;
      const initialEvent = urlEvent || savedForm.event || '';
      const matchedEv = ALL_EVENTS.find((e) => e.value === initialEvent);
      let initSize = parseInt(savedForm.teamSize || '1', 10);
      if (matchedEv && !matchedEv.allowedSizes.includes(initSize)) {
        initSize = matchedEv.allowedSizes[0];
      }
      const restoredForm = {
        ...DEFAULT_FORM_STATE,
        ...savedForm,
        event: initialEvent,
        teamSize: initSize.toString(),
        members: resizeMembersList(
          initSize,
          savedForm.members || [],
          savedForm.course || '',
          savedForm.branch || '',
          savedForm.year || ''
        ),
      };
      const emailVerifiedInDraft = Boolean(
        restoredForm.leaderEmailVerificationToken &&
          restoredForm.leaderVerifiedEmail &&
          restoredForm.leaderVerifiedEmail ===
            (restoredForm.leaderEmail || '').trim().toLowerCase()
      );
      const safeStep =
        emailVerifiedInDraft &&
        typeof parsed.step === 'number' &&
        parsed.step >= 0 &&
        parsed.step <= 2
          ? parsed.step
          : 0;
      return {
        formData: restoredForm,
        step: safeStep,
        sameAsCalling: Boolean(parsed.sameAsCalling),
        savedAt: parsed.savedAt || null,
      };
    }
  } catch {
    // Ignore corrupted storage
  }

  const matchedUrl = urlEvent ? ALL_EVENTS.find((e) => e.value === urlEvent) : null;
  const defaultSize = matchedUrl ? matchedUrl.allowedSizes[0] : 1;
  return {
    formData: {
      ...DEFAULT_FORM_STATE,
      event: matchedUrl ? matchedUrl.value : '',
      teamSize: defaultSize.toString(),
      members: resizeMembersList(defaultSize),
    },
    step: 0,
    sameAsCalling: false,
    savedAt: null,
  };
}

const EventRegistration = () => {
  const [searchParams] = useSearchParams();
  const urlEvent = searchParams.get('event');
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const submitBtnRef = useRef(null);
  const submittingRef = useRef(false);
  const [launchOrigin, setLaunchOrigin] = useState(null);

  const [webGLOk, setWebGLOk] = useState(() => checkWebGL());
  const [isPhone, setIsPhone] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const initialDraft = useMemo(() => loadSavedDraft(urlEvent), [urlEvent]);

  const [formData, setFormData] = useState(initialDraft.formData);
  const [step, setStep] = useState(initialDraft.step);
  const [sameAsCalling, setSameAsCalling] = useState(initialDraft.sameAsCalling);
  const [lastSavedAt, setLastSavedAt] = useState(initialDraft.savedAt);

  const [checkingStep, setCheckingStep] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState({});
  const [otpCode, setOtpCode] = useState('');
  const [otpSentToEmail, setOtpSentToEmail] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [error, setError] = useState(null);
  const [touched, setTouched] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  const [siteSettings, setSiteSettings] = useState(() => {
    try {
      const cached = sessionStorage.getItem(SETTINGS_CACHE_KEY);
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore storage errors
    }
    return {
      registrationOpen: true,
      closedMessage: '',
      eventStatus: {},
    };
  });

  const [registeredDetails, setRegisteredDetails] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const onResize = () => setIsPhone(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Auto-clear error alert banner cleanly after 5.5s so alerts never stick until browser refresh
  useEffect(() => {
    if (!error) return undefined;
    const t = setTimeout(() => setError(null), 5500);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const t = setTimeout(() => setOtpCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  // Continuous visible autosave (fast 250ms debounce + beforeunload safety flush)
  const persistDraftNow = useCallback(
    (nextForm, nextStep, nextSame) => {
      if (registeredDetails) return;
      try {
        const nowIso = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        localStorage.setItem(
          LS_KEY,
          JSON.stringify({
            formData: nextForm,
            step: nextStep,
            sameAsCalling: nextSame,
            savedAt: nowIso,
          })
        );
        setLastSavedAt(nowIso);
      } catch {
        // Ignore storage quota errors
      }
    },
    [registeredDetails]
  );

  useEffect(() => {
    if (registeredDetails) return undefined;
    const timer = setTimeout(() => {
      persistDraftNow(formData, step, sameAsCalling);
    }, 250);
    return () => clearTimeout(timer);
  }, [formData, step, sameAsCalling, registeredDetails, persistDraftNow]);

  useEffect(() => {
    if (registeredDetails) return undefined;
    const onUnload = () => {
      persistDraftNow(formData, step, sameAsCalling);
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [formData, step, sameAsCalling, registeredDetails, persistDraftNow]);

  const deleteDraftPhotoQuietly = useCallback((publicId, deleteToken) => {
    if (!publicId || !deleteToken) return;
    const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
    axios
      .post(
        `${backendUrl}/api/delete-photo`,
        { publicId, deleteToken },
        { timeout: 6000 }
      )
      .catch(() => {});
  }, []);

  const uploadPhotoToBackend = useCallback(async (rawFile, role) => {
    const preparedFile = await prepareImageForUpload(rawFile);
    const body = new FormData();
    body.append('photo', preparedFile);
    body.append('role', role);

    const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
    const res = await axios.post(`${backendUrl}/api/upload-photo`, body, {
      timeout: 30000,
    });
    if (!res.data?.url) {
      throw new Error('Upload succeeded without a photo URL');
    }
    return res.data;
  }, []);

  const handleResetDraft = () => {
    deleteDraftPhotoQuietly(
      formData.leaderPhotoPublicId,
      formData.leaderPhotoDeleteToken
    );
    (formData.members || []).forEach((m) => {
      deleteDraftPhotoQuietly(m?.photoPublicId, m?.photoDeleteToken);
    });
    try {
      localStorage.removeItem(LS_KEY);
    } catch {
      // ignore
    }
    setFormData(DEFAULT_FORM_STATE);
    setStep(0);
    setSameAsCalling(false);
    setTouched({});
    setFieldErrors({});
    setUploadingPhotos({});
    setOtpCode('');
    setOtpSentToEmail('');
    setOtpCooldown(0);
    setError(null);
    setLastSavedAt(null);
  };

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
        const res = await axios.get(`${backendUrl}/api/settings`, { timeout: 5000 });
        if (res.data) {
          setSiteSettings(res.data);
          try {
            sessionStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(res.data));
          } catch {
            // ignore
          }
        }
      } catch {
        // Fallback to cached or default settings if API is temporarily unreachable
      }
    };
    fetchSettings();

    // Flush any queued client issue from an earlier network drop
    try {
      const pending = localStorage.getItem(PENDING_ISSUE_KEY);
      if (pending) {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
        axios
          .post(`${backendUrl}/api/log-registration-issue`, JSON.parse(pending), { timeout: 5000 })
          .then(() => localStorage.removeItem(PENDING_ISSUE_KEY))
          .catch(() => {});
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const activeEventObj = useMemo(
    () => ALL_EVENTS.find((e) => e.value === formData.event),
    [formData.event]
  );

  const handleEventDropdownChange = (e) => {
    const eventVal = e.target.value;
    setTouched((prev) => ({ ...prev, event: true }));

    if (!eventVal) {
      setFormData((prev) => ({
        ...prev,
        event: '',
        teamSize: '1',
        members: [],
      }));
      setFieldErrors((prev) => ({
        ...prev,
        event: 'Please select a fest event',
      }));
      return;
    }

    const ev = ALL_EVENTS.find((item) => item.value === eventVal);
    if (!ev) return;

    if (siteSettings.eventStatus && siteSettings.eventStatus[eventVal] === false) {
      setError(`Registrations for ${ev.label} are currently closed.`);
      return;
    }

    const targetSize = ev.allowedSizes[0];
    setFormData((prev) => ({
      ...prev,
      event: eventVal,
      teamSize: targetSize.toString(),
      members: resizeMembersList(
        targetSize,
        prev.members,
        prev.course,
        prev.branch,
        prev.year
      ),
    }));
    setFieldErrors((prev) => ({
      ...prev,
      event: '',
      projectTitle: '',
      projectDescription: '',
      projectDomain: '',
      customProjectDomain: '',
      projectGithubUrl: '',
      projectLiveUrl: '',
      projectPptOrDemoUrl: '',
    }));
    setError(null);
  };

  const handleTeamSizeSelectChange = (sizeNum) => {
    setFormData((prev) => ({
      ...prev,
      teamSize: sizeNum.toString(),
      members: resizeMembersList(
        sizeNum,
        prev.members,
        prev.course,
        prev.branch,
        prev.year
      ),
    }));
  };

  const validate = useCallback((name, value, context = {}) => {
    switch (name) {
      case 'event':
        return value ? '' : 'Please select a fest event';
      case 'teamName':
        return value && value.trim().length >= 3 ? '' : 'Min 3 characters';
      case 'leaderName':
        return value && value.trim() ? '' : 'Leader name is required';
      case 'leaderEmail':
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || '')
          ? ''
          : 'Valid email required';
      case 'leaderMobile':
        return /^[6-9]\d{9}$/.test(value || '')
          ? ''
          : 'Valid 10-digit number required';
      case 'leaderWhatsapp':
        return /^[6-9]\d{9}$/.test(value || '')
          ? ''
          : 'Valid 10-digit WhatsApp number required';
      case 'college':
        return value ? '' : 'Please select college';
      case 'course':
        return value ? '' : 'Please select course';
      case 'branch':
        return value ? '' : 'Please select branch';
      case 'year':
        return value ? '' : 'Please select year';
      case 'leaderPhoto':
        return value ? '' : 'Leader profile photo is required';
      case 'projectTitle':
      case 'projectDescription':
      case 'projectDomain':
      case 'customProjectDomain':
      case 'projectGithubUrl':
      case 'projectLiveUrl':
      case 'projectPptOrDemoUrl':
        return validateProjectField(name, value, context);
      default:
        return '';
    }
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const cleanEmailLower = name === 'leaderEmail' ? value.trim().toLowerCase() : '';
    const nextContext = {
      ...formData,
      [name]: value,
      ...(name === 'projectDomain' && value !== 'Other' ? { customProjectDomain: '' } : {}),
    };
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'leaderMobile' && sameAsCalling) {
        next.leaderWhatsapp = value;
      }
      if (name === 'leaderEmail' && prev.leaderVerifiedEmail !== cleanEmailLower) {
        next.leaderEmailVerificationToken = '';
        next.leaderVerifiedEmail = '';
      }
      if (name === 'projectDomain' && value !== 'Other') {
        next.customProjectDomain = '';
      }
      return next;
    });
    if (name === 'leaderEmail' && otpSentToEmail && otpSentToEmail !== cleanEmailLower) {
      setOtpCode('');
    }
    setTouched((prev) => ({ ...prev, [name]: true }));
    setFieldErrors((prev) => ({
      ...prev,
      [name]: validate(name, value, nextContext),
      ...(name === 'projectDomain' && value !== 'Other' ? { customProjectDomain: '' } : {}),
    }));
  };

  const normalizedLeaderEmail = (formData.leaderEmail || '').trim().toLowerCase();
  const isLeaderEmailVerified = Boolean(
    formData.leaderEmailVerificationToken &&
      normalizedLeaderEmail &&
      formData.leaderVerifiedEmail === normalizedLeaderEmail
  );

  const handleSendLeaderOtp = async () => {
    const emailErr = validate('leaderEmail', formData.leaderEmail);
    if (emailErr) {
      setTouched((prev) => ({ ...prev, leaderEmail: true }));
      setFieldErrors((prev) => ({ ...prev, leaderEmail: emailErr }));
      return setError('Enter a valid Team Leader email address to receive the OTP.');
    }

    setOtpSending(true);
    setError(null);
    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
      const res = await axios.post(
        `${backendUrl}/api/send-leader-otp`,
        {
          leaderEmail: normalizedLeaderEmail,
          leaderName: formData.leaderName?.trim() || '',
        },
        { timeout: 20000 }
      );
      setOtpSentToEmail(normalizedLeaderEmail);
      setOtpCode('');
      setOtpCooldown(res.data?.cooldownSeconds || 45);
      setFieldErrors((prev) => ({ ...prev, leaderOtp: '' }));
    } catch (err) {
      const data = err.response?.data || {};
      if (data.retryAfterSeconds) {
        setOtpCooldown(Number(data.retryAfterSeconds) || 45);
        setOtpSentToEmail(normalizedLeaderEmail);
      }
      const msg = data.message || 'Unable to send alphanumeric OTP email. Please retry.';
      setFieldErrors((prev) => ({ ...prev, leaderOtp: msg }));
      setTouched((prev) => ({ ...prev, leaderOtp: true }));
      setError(msg);
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyLeaderOtp = async () => {
    const cleanOtp = String(otpCode || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(cleanOtp)) {
      setTouched((prev) => ({ ...prev, leaderOtp: true }));
      setFieldErrors((prev) => ({
        ...prev,
        leaderOtp: 'Enter the 6-character alphanumeric OTP sent to your email.',
      }));
      return setError('Enter the 6-character alphanumeric OTP sent to your email.');
    }

    setOtpVerifying(true);
    setError(null);
    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
      const res = await axios.post(
        `${backendUrl}/api/verify-leader-otp`,
        {
          leaderEmail: normalizedLeaderEmail,
          otp: cleanOtp,
        },
        { timeout: 15000 }
      );
      if (res.data?.verified && res.data?.verificationToken) {
        setFormData((prev) => ({
          ...prev,
          leaderEmailVerificationToken: res.data.verificationToken,
          leaderVerifiedEmail: normalizedLeaderEmail,
        }));
        setOtpCode('');
        setFieldErrors((prev) => ({
          ...prev,
          leaderEmail: '',
          leaderOtp: '',
        }));
      }
    } catch (err) {
      const msg =
        err.response?.data?.message || 'OTP verification failed. Please check the code and retry.';
      setTouched((prev) => ({ ...prev, leaderOtp: true }));
      setFieldErrors((prev) => ({ ...prev, leaderOtp: msg }));
      setError(msg);
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setFieldErrors((prev) => ({ ...prev, [name]: validate(name, value) }));
  };

  const handleSameAsCallingToggle = () => {
    setSameAsCalling((prev) => {
      const next = !prev;
      if (next) {
        setFormData((curr) => ({ ...curr, leaderWhatsapp: curr.leaderMobile }));
        setFieldErrors((curr) => ({
          ...curr,
          leaderWhatsapp: validate('leaderWhatsapp', formData.leaderMobile),
        }));
      }
      return next;
    });
  };

  const handleMemberChange = (index, field, value) => {
    const updated = [...formData.members];
    updated[index] = { ...updated[index], [field]: value };
    setFormData((prev) => ({ ...prev, members: updated }));
    const errKey = `members.${index}.${field}`;
    setFieldErrors((prev) => {
      if (!prev[errKey]) return prev;
      const copy = { ...prev };
      delete copy[errKey];
      return copy;
    });
  };

  const handleLeaderPhotoSelect = async (file) => {
    const prevPublicId = formData.leaderPhotoPublicId;
    const prevDeleteToken = formData.leaderPhotoDeleteToken;
    setUploadingPhotos((prev) => ({ ...prev, leader: true }));
    setError(null);
    try {
      const uploaded = await uploadPhotoToBackend(file, 'leader');
      setFormData((prev) => ({
        ...prev,
        leaderPhoto: uploaded.url,
        leaderPhotoPublicId: uploaded.publicId || '',
        leaderPhotoDeleteToken: uploaded.deleteToken || '',
      }));
      setTouched((prev) => ({ ...prev, leaderPhoto: true }));
      setFieldErrors((prev) => ({ ...prev, leaderPhoto: '' }));
      if (prevPublicId && prevPublicId !== uploaded.publicId) {
        deleteDraftPhotoQuietly(prevPublicId, prevDeleteToken);
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Failed to upload Team Leader photo.';
      setTouched((prev) => ({ ...prev, leaderPhoto: true }));
      setFieldErrors((prev) => ({ ...prev, leaderPhoto: msg }));
      setError(msg);
    } finally {
      setUploadingPhotos((prev) => ({ ...prev, leader: false }));
    }
  };

  const handleLeaderPhotoRemove = () => {
    deleteDraftPhotoQuietly(
      formData.leaderPhotoPublicId,
      formData.leaderPhotoDeleteToken
    );
    setFormData((prev) => ({
      ...prev,
      leaderPhoto: '',
      leaderPhotoPublicId: '',
      leaderPhotoDeleteToken: '',
    }));
    setTouched((prev) => ({ ...prev, leaderPhoto: true }));
    setFieldErrors((prev) => ({
      ...prev,
      leaderPhoto: 'Leader profile photo is required',
    }));
  };

  const handleMemberPhotoSelect = async (index, file) => {
    const uploadKey = `member-${index}`;
    const errKey = `members.${index}.photo`;
    const prevMember = formData.members[index] || {};
    const prevPublicId = prevMember.photoPublicId;
    const prevDeleteToken = prevMember.photoDeleteToken;

    setUploadingPhotos((prev) => ({ ...prev, [uploadKey]: true }));
    setError(null);
    try {
      const uploaded = await uploadPhotoToBackend(file, 'member');
      setFormData((prev) => {
        const updated = [...prev.members];
        if (!updated[index]) return prev;
        updated[index] = {
          ...updated[index],
          photo: uploaded.url,
          photoPublicId: uploaded.publicId || '',
          photoDeleteToken: uploaded.deleteToken || '',
        };
        return { ...prev, members: updated };
      });
      setTouched((prev) => ({ ...prev, [errKey]: true }));
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[errKey];
        return copy;
      });
      if (prevPublicId && prevPublicId !== uploaded.publicId) {
        deleteDraftPhotoQuietly(prevPublicId, prevDeleteToken);
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        `Failed to upload photo for Teammate #${index + 2}.`;
      setTouched((prev) => ({ ...prev, [errKey]: true }));
      setFieldErrors((prev) => ({ ...prev, [errKey]: msg }));
      setError(msg);
    } finally {
      setUploadingPhotos((prev) => ({ ...prev, [uploadKey]: false }));
    }
  };

  const handleMemberPhotoRemove = (index) => {
    const errKey = `members.${index}.photo`;
    const targetMember = formData.members[index] || {};
    deleteDraftPhotoQuietly(
      targetMember.photoPublicId,
      targetMember.photoDeleteToken
    );
    setFormData((prev) => {
      const updated = [...prev.members];
      if (!updated[index]) return prev;
      updated[index] = {
        ...updated[index],
        photo: '',
        photoPublicId: '',
        photoDeleteToken: '',
      };
      return { ...prev, members: updated };
    });
    setTouched((prev) => ({ ...prev, [errKey]: true }));
    setFieldErrors((prev) => ({ ...prev, [errKey]: 'Profile photo required' }));
  };

  const handleCopy = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Focus & jump to exact conflicting field so user can edit immediately
  const focusConflictField = useCallback((field, targetStep, msg) => {
    if (typeof targetStep === 'number') {
      setStep(targetStep);
    }
    if (field) {
      setTouched((prev) => ({ ...prev, [field]: true }));
      setFieldErrors((prev) => ({ ...prev, [field]: msg }));
      setTimeout(() => {
        const el = document.querySelector(`[name="${field}"]`);
        if (el && typeof el.focus === 'function') {
          el.focus({ preventScroll: false });
        }
      }, 120);
    }
    setError(msg);
  }, []);

  const completionProgress = useMemo(() => {
    const reqFields = [
      'event',
      'teamName',
      'leaderName',
      'leaderEmail',
      'leaderMobile',
      'leaderWhatsapp',
      'leaderPhoto',
      'college',
      'course',
      'branch',
      'year',
    ];
    if (formData.event === PROJECT_EXHIBITION_EVENT) {
      reqFields.push('projectTitle', 'projectDescription', 'projectDomain', 'projectGithubUrl');
      if (formData.projectDomain === 'Other') {
        reqFields.push('customProjectDomain');
      }
    }
    const filled =
      reqFields.filter((f) => formData[f] && !validate(f, formData[f], formData)).length +
      (isLeaderEmailVerified ? 1 : 0);
    let basePct = (filled / (reqFields.length + 1)) * 60;
    if (step >= 1) basePct += 20;
    if (step >= 2) basePct += 20;
    return Math.min(100, Math.floor(basePct));
  }, [formData, step, validate, isLeaderEmailVerified]);

  const nextStep = async () => {
    setError(null);
    if (step === 0) {
      if (!siteSettings.registrationOpen) {
        return setError(
          siteSettings.closedMessage || 'Registrations are currently closed.'
        );
      }
      if (!formData.event) {
        return setError('Please select a fest event to continue.');
      }
      if (
        siteSettings.eventStatus &&
        siteSettings.eventStatus[formData.event] === false
      ) {
        return setError('Registrations for this selected event are closed.');
      }

      if (uploadingPhotos.leader) {
        return setError('Please wait for the Team Leader profile photo upload to finish.');
      }

      const step0Fields = [
        'event',
        'teamName',
        'leaderName',
        'leaderEmail',
        'leaderMobile',
        'leaderWhatsapp',
        'leaderPhoto',
        'college',
        'course',
        'branch',
        'year',
      ];
      if (formData.event === PROJECT_EXHIBITION_EVENT) {
        PROJECT_FORM_FIELDS.forEach((pf) => {
          step0Fields.push(pf);
        });
      }
      const newErrors = {};
      step0Fields.forEach((f) => {
        newErrors[f] = validate(f, formData[f], formData);
      });

      if (formData.college === 'OTHER' && !formData.customCollege?.trim()) {
        newErrors.customCollege = 'Please enter your custom college name';
      }

      setFieldErrors((prev) => ({ ...prev, ...newErrors }));
      setTouched((prev) => {
        const allTouched = { ...prev };
        step0Fields.forEach((f) => {
          allTouched[f] = true;
        });
        return allTouched;
      });

      if (Object.values(newErrors).some(Boolean)) {
        return setError('Please review and complete all required fields.');
      }

      if (!isLeaderEmailVerified) {
        setTouched((prev) => ({ ...prev, leaderEmail: true, leaderOtp: true }));
        setFieldErrors((prev) => ({
          ...prev,
          leaderOtp:
            'Please verify your Team Leader email using the alphanumeric OTP before proceeding.',
        }));
        setTimeout(() => {
          const otpEl = document.querySelector('[name="leaderOtp"]');
          if (otpEl && typeof otpEl.focus === 'function') {
            otpEl.focus({ preventScroll: false });
          }
        }, 80);
        return setError(
          'Team Leader email verification via alphanumeric OTP is required to complete Step 1.'
        );
      }

      // Live DB availability check for Team Name + Leader Email + Leader Mobile + 2-Event Cap
      try {
        setCheckingStep(true);
        const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
        const res = await axios.post(
          `${backendUrl}/api/check-availability`,
          {
            teamName: formData.teamName.trim(),
            leaderEmail: formData.leaderEmail.trim().toLowerCase(),
            leaderMobile: formData.leaderMobile.trim(),
            leaderWhatsapp: formData.leaderWhatsapp.trim(),
            event: formData.event,
            members: [],
          },
          { timeout: 5000 }
        );
        if (res.data && res.data.available === false) {
          return focusConflictField(
            res.data.field,
            res.data.step ?? 0,
            res.data.message
          );
        }
      } catch {
        // Non-fatal if pre-check offline; enforced again atomically on final submit
      } finally {
        setCheckingStep(false);
      }
    }

    if (step === 1) {
      const teamSizeNum = parseInt(formData.teamSize, 10);
      if (teamSizeNum > 1) {
        const uploadingAnyMember = formData.members.some(
          (_, idx) => uploadingPhotos[`member-${idx}`]
        );
        if (uploadingAnyMember) {
          return setError('Please wait for all team member profile photo uploads to finish.');
        }

        const memberErrors = {};
        const memberTouched = {};

        for (let i = 0; i < formData.members.length; i += 1) {
          const m = formData.members[i];
          if (!m.name || !m.name.trim()) {
            memberErrors[`members.${i}.name`] = 'Name required';
            memberTouched[`members.${i}.name`] = true;
          }
          if (!m.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email.trim())) {
            memberErrors[`members.${i}.email`] = 'Valid email required';
            memberTouched[`members.${i}.email`] = true;
          }
          if (!m.mobile || !/^[6-9]\d{9}$/.test(String(m.mobile).trim())) {
            memberErrors[`members.${i}.mobile`] = 'Valid 10-digit mobile required';
            memberTouched[`members.${i}.mobile`] = true;
          }
          if (!m.photo) {
            memberErrors[`members.${i}.photo`] = 'Profile photo required';
            memberTouched[`members.${i}.photo`] = true;
          }
        }

        if (Object.keys(memberErrors).length > 0) {
          setFieldErrors((prev) => ({ ...prev, ...memberErrors }));
          setTouched((prev) => ({ ...prev, ...memberTouched }));
          return setError('Please enter valid Name, Email, Mobile & Profile Photo for all team members.');
        }

        const leaderEmail = formData.leaderEmail.trim().toLowerCase();
        const seenEmails = new Set([leaderEmail]);
        const seenMobiles = new Set([formData.leaderMobile.trim()]);

        for (let i = 0; i < formData.members.length; i += 1) {
          const mEmail = formData.members[i].email.trim().toLowerCase();
          const mMobile = String(formData.members[i].mobile || '').trim();
          if (seenEmails.has(mEmail)) {
            return focusConflictField(
              `members.${i}.email`,
              1,
              `Duplicate email "${mEmail}" in squad. Every member must use a unique email.`
            );
          }
          seenEmails.add(mEmail);

          if (seenMobiles.has(mMobile)) {
            return focusConflictField(
              `members.${i}.mobile`,
              1,
              `Duplicate mobile "${mMobile}" in squad. Every member must use a unique mobile.`
            );
          }
          seenMobiles.add(mMobile);
        }

        // Live DB availability check for all Members against duplicates & 2-event max rule
        try {
          setCheckingStep(true);
          const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
          const res = await axios.post(
            `${backendUrl}/api/check-availability`,
            {
              teamName: formData.teamName.trim(),
              leaderEmail: formData.leaderEmail.trim().toLowerCase(),
              leaderMobile: formData.leaderMobile.trim(),
              leaderWhatsapp: formData.leaderWhatsapp.trim(),
              event: formData.event,
              members: formData.members.map((m) => ({
                name: m.name.trim(),
                email: m.email.trim().toLowerCase(),
                mobile: String(m.mobile || '').trim(),
              })),
            },
            { timeout: 5000 }
          );
          if (res.data && res.data.available === false) {
            return focusConflictField(
              res.data.field,
              res.data.step ?? 1,
              res.data.message
            );
          }
        } catch {
          // Enforced atomically on final submit
        } finally {
          setCheckingStep(false);
        }
      }
    }

    setStep((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitForm = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setLoading(true);
    setError(null);

    if (submitBtnRef.current) {
      const rect = submitBtnRef.current.getBoundingClientRect();
      setLaunchOrigin({
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.5,
      });
    }

    try {
      if (!siteSettings.registrationOpen) {
        setLoading(false);
        return setError(
          siteSettings.closedMessage || 'Registrations are currently closed.'
        );
      }

      const teamSizeNum = parseInt(formData.teamSize, 10);
      const finalCollege =
        formData.college === 'OTHER'
          ? formData.customCollege?.trim() || 'Other'
          : formData.college;

      const payload = {
        teamName: formData.teamName.trim(),
        leaderName: formData.leaderName.trim(),
        leaderEmail: formData.leaderEmail.trim().toLowerCase(),
        leaderEmailVerificationToken: formData.leaderEmailVerificationToken,
        leaderMobile: formData.leaderMobile.trim(),
        leaderWhatsapp: formData.leaderWhatsapp.trim(),
        leaderPhoto: formData.leaderPhoto,
        leaderPhotoPublicId: formData.leaderPhotoPublicId || '',
        college: finalCollege,
        course: formData.course,
        branch: formData.branch,
        year: formData.year,
        event: formData.event,
        teamSize: teamSizeNum,
        ...(formData.event === PROJECT_EXHIBITION_EVENT
          ? { projectDetails: buildProjectDetailsPayload(formData) }
          : {}),
        members: formData.members.map((m) => {
          const memberCollege =
            m.college === 'OTHER'
              ? m.customCollege?.trim() || finalCollege
              : m.college?.trim() || finalCollege;
          return {
            name: m.name.trim(),
            email: m.email.trim().toLowerCase(),
            mobile: String(m.mobile || '').trim(),
            college: memberCollege,
            course: m.course || formData.course,
            year: m.year || formData.year,
            photo: m.photo || '',
            photoPublicId: m.photoPublicId || ''
          };
        }),
      };

      const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
      const res = await axios.post(`${backendUrl}/api/event-register`, payload, {
        timeout: 20000,
      });

      if (res.status === 201 || res.data?.teamId) {
        localStorage.removeItem(LS_KEY);
        const soloFormat =
          activeEventObj?.allowedSizes?.length === 1 && activeEventObj.allowedSizes[0] === 1;
        setRegisteredDetails({
          teamId: res.data.teamId,
          teamName: formData.teamName,
          leaderName: formData.leaderName,
          leaderEmail: res.data.studentLoginEmail || formData.leaderEmail.trim().toLowerCase(),
          eventLabel: activeEventObj?.label || formData.event,
          teamSize: teamSizeNum,
          isSolo: soloFormat,
          isNewStudentAccount: Boolean(res.data?.isNewStudentAccount),
        });
      }
    } catch (err) {
      const errData = err.response?.data;
      const msg =
        errData?.message ||
        err.message ||
        'Registration failed. Please check network connection.';

      // If network/gateway failed BEFORE reaching eventRegisterController, log fallback issue to DB
      const status = err.response?.status;
      if (!status || status >= 502) {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || '';
        const teamSizeNum = parseInt(formData.teamSize, 10) || 1;
        const finalCollege =
          formData.college === 'OTHER'
            ? formData.customCollege?.trim() || 'Other'
            : formData.college;
        const issuePayload = {
          teamName: formData.teamName.trim(),
          leaderName: formData.leaderName.trim(),
          leaderEmail: formData.leaderEmail.trim().toLowerCase(),
          leaderMobile: formData.leaderMobile.trim(),
          leaderWhatsapp: formData.leaderWhatsapp.trim(),
          college: finalCollege,
          customCollege: formData.customCollege.trim(),
          course: formData.course,
          branch: formData.branch,
          year: formData.year,
          event: formData.event,
          teamSize: teamSizeNum,
          members: formData.members.map((m) => ({
            name: m.name.trim(),
            email: m.email.trim().toLowerCase(),
            mobile: String(m.mobile || '').trim(),
          })),
          errorType: !status ? 'network_timeout' : 'server_error',
          httpStatus: status || 0,
          errorMessage: msg,
        };
        axios
          .post(`${backendUrl}/api/log-registration-issue`, issuePayload, { timeout: 5000 })
          .catch(() => {
            try {
              localStorage.setItem(PENDING_ISSUE_KEY, JSON.stringify(issuePayload));
            } catch {
              // ignore quota error
            }
          });
      }

      // Bring user directly back to exact conflicting step & highlight field for editing!
      if (errData?.field || typeof errData?.step === 'number') {
        focusConflictField(errData.field, errData.step, msg);
      } else {
        setError(msg);
      }
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (checkingStep || loading) return;
    if (step < STEPS.length - 1) {
      nextStep();
    } else {
      submitForm();
    }
  };

  const show3DVault = webGLOk && !isPhone && !prefersReduced;
  const isTeamSizeLocked =
    !activeEventObj || activeEventObj.allowedSizes.length <= 1;

  return (
    <main className="lc-root min-h-[100dvh] pt-28 sm:pt-32 pb-12 sm:pb-16 px-3 sm:px-6 lg:px-8 relative overflow-x-clip bg-[#f5f6fa] selection:bg-[#223668] selection:text-white">
      <SeoHead
        title="Register Your Squad (Free Entry) | CROSSROADS 2k27 — HIET Ghaziabad"
        description="Complete free online registration for CROSSROADS 2k27 Annual Fest at HIET Ghaziabad (Dec 15, 2026 – Feb 10, 2027). Autosave enabled, duplicate protection, and instant team email pass."
        path={ROUTE_PATHS.register}
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: ROUTE_PATHS.home },
            { name: 'Events', path: ROUTE_PATHS.events },
            { name: 'Register', path: ROUTE_PATHS.register },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            name: 'CROSSROADS 2k27 Annual Fest Registration',
            url: `${SITE_URL}/register`,
          },
        ]}
      />
      {/* Sunstone Light Slate & Subtle Navy Header Ambient Backdrop */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute inset-x-0 top-0 h-56 ss-navy-hero opacity-[0.07]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(222,200,160,0.22)_0%,rgba(245,246,250,0.92)_55%,rgba(245,246,250,1)_100%)]" />
      </div>

      {show3DVault && (
        <div className="fixed inset-0 z-[1] pointer-events-none opacity-65">
          <WebGLErrorBoundary onError={() => setWebGLOk(false)}>
            <Suspense fallback={null}>
              <RegistrationVaultBackdrop
                reducedMotion={!!prefersReduced}
                onWebGLError={() => setWebGLOk(false)}
              />
            </Suspense>
          </WebGLErrorBoundary>
        </div>
      )}

      <div className="fixed inset-0 z-[2] pointer-events-none">
        <FloatingParticles density="sparse" />
      </div>

      {/* Full-Height Page-Flow Registration Container (No Inner Form Scroll) */}
      <div className="relative z-10 w-full max-w-6xl mx-auto">
        <div className="mb-2.5 flex justify-center md:justify-start">
          <Breadcrumbs
            items={[
              { name: 'Home', path: ROUTE_PATHS.home },
              { name: 'Events', path: ROUTE_PATHS.events },
              { name: 'Squad Registration' },
            ]}
          />
        </div>
        {/* Compact Header Strip + Live Autosave Indicator */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 mb-3.5 sm:mb-4">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
            <h1 className="text-xl sm:text-3xl font-extrabold text-[#223668] tracking-tight">
              <SplitText text="EVENT" immediate by="chars" stagger={0.03} wordClassName="text-[#223668]" />{' '}
              <ShinyText className="text-[#c88c32]">REGISTRATION</ShinyText>
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#a6e3d8]/45 border border-[#006064]/25 text-[#006064] font-mono text-[10px] font-bold whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#006064] animate-ping" />
              Dec 15 – Feb 10 • Feb 26–27 • Max 2 Events / Person
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
            {lastSavedAt && (
              <span
                title="Form progress is saved automatically on this browser"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#223668]/15 text-[10px] font-mono text-[#223668] shadow-xs"
              >
                <Save size={11} className="text-[#006064]" />
                <span>Autosaved {lastSavedAt}</span>
                <button
                  type="button"
                  onClick={handleResetDraft}
                  title="Clear saved draft"
                  className="ml-1 text-[#64748b] hover:text-red-600 transition-colors cursor-pointer"
                >
                  <RotateCcw size={11} />
                </button>
              </span>
            )}

            <button
              type="button"
              onClick={() => setIsRulesOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#223668] hover:bg-[#16203a] text-white font-bold text-[11px] uppercase tracking-wider shadow-xs transition-colors cursor-pointer"
            >
              <ShieldCheck size={14} />
              <span>Guidelines</span>
            </button>
            <SchedulePosterActions size="compact" />
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#f2e8d9]/60 border border-[#223668]/20 text-[#223668] font-bold text-[11px] uppercase tracking-wider shadow-xs transition-colors"
            >
              <ExternalLink size={13} className="text-[#176b9b]" />
              <span>17 Events</span>
            </Link>
          </div>
        </div>

        {!siteSettings.registrationOpen && (
          <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2.5">
            <AlertCircle size={18} className="text-red-600 shrink-0" />
            <p className="font-semibold">
              {siteSettings.closedMessage ||
                'Online registrations for CROSSROADS 2k27 are currently closed.'}
            </p>
          </div>
        )}

        {/* Unified Sunstone White Registration Form Card */}
        <div className="relative bg-white border border-[#223668]/15 rounded-xl sm:rounded-2xl shadow-[0_20px_50px_rgba(34,54,104,0.1)] overflow-hidden">
          <TempleProgressBar progress={completionProgress} />
          <CornerFiligree className="top-2 left-2 opacity-25" />
          <CornerFiligree className="top-2 right-2 rotate-90 opacity-25" />

          {/* Gliding Stepper Strip */}
          <div className="px-3 sm:px-6 py-2.5 sm:py-3 border-b border-[#223668]/12 bg-[#f5f6fa] flex flex-wrap items-center justify-center gap-2">
            <div className="flex items-center justify-center gap-2 sm:gap-4 w-full sm:w-auto">
              {STEPS.map((label, i) => {
                const isActive = step === i;
                const isDone = step > i;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      if (i < step) setStep(i);
                    }}
                    disabled={i > step}
                    className={`relative flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 rounded-lg shrink-0 transition-colors ${
                      i < step ? 'cursor-pointer hover:bg-white/60' : 'cursor-default'
                    }`}
                  >
                    {isActive && (
                      <Motion.span
                        layoutId="regActiveStepBg"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-lg bg-white border border-[#223668]/15 shadow-xs"
                      />
                    )}
                    <Motion.div
                      animate={isActive && !prefersReduced ? { scale: [1, 1.08, 1] } : undefined}
                      transition={{ duration: 0.35 }}
                      className={`relative z-10 w-6 h-6 sm:w-7 sm:h-7 rounded-md flex items-center justify-center font-black text-xs border transition-all ${
                        isDone
                          ? 'bg-[#006064] border-[#006064] text-white'
                          : isActive
                          ? 'bg-[#223668] border-[#223668] text-white shadow-sm'
                          : 'bg-white border-[#9e9e9e] text-[#64748b]'
                      }`}
                    >
                      {isDone ? <Check size={14} /> : i + 1}
                    </Motion.div>
                    <span
                      className={`relative z-10 text-[10px] sm:text-xs font-bold uppercase tracking-wider whitespace-nowrap ${
                        step >= i ? 'text-[#223668]' : 'text-[#64748b]'
                      }`}
                    >
                      <span className="sm:hidden">
                        {i === 0 ? 'Info' : i === 1 ? 'Team' : 'Review'}
                      </span>
                      <span className="hidden sm:inline">{label}</span>
                    </span>
                    {i < STEPS.length - 1 && (
                      <span
                        className={`relative z-10 w-4 sm:w-8 h-[2px] rounded-full ml-1 transition-colors duration-300 ${
                          isDone ? 'bg-[#006064]' : 'bg-[#223668]/18'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step Body + Keyboard Submit Flow */}
          <form onSubmit={handleFormSubmit} noValidate>
            <div className="p-4 sm:p-6 lg:px-7 lg:py-5">
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <Motion.div
                    key="step0"
                    initial={{ opacity: 0, x: -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 18 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-3.5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
                      <StoneSelectField
                        label="Annual Fest Event *"
                        name="event"
                        value={formData.event}
                        onChange={handleEventDropdownChange}
                        onBlur={handleBlur}
                        error={fieldErrors.event}
                        touched={touched.event}
                        icon={Trophy}
                        className="sm:col-span-2"
                        labelRight={
                          activeEventObj && (
                            <span className="text-[10px] font-mono text-[#006064] bg-[#a6e3d8]/45 border border-[#006064]/25 px-2 py-0.5 rounded shrink-0">
                              {activeEventObj.badge}
                            </span>
                          )
                        }
                      >
                        <option value="">Select Fest Event</option>
                        {ALL_EVENTS.map((ev) => {
                          const isClosed =
                            siteSettings.eventStatus &&
                            siteSettings.eventStatus[ev.value] === false;
                          return (
                            <option
                              key={ev.value}
                              value={ev.value}
                              disabled={isClosed}
                            >
                              {ev.label} — {ev.badge}
                              {isClosed ? ' [Closed]' : ''}
                            </option>
                          );
                        })}
                      </StoneSelectField>

                      <StoneSelectField
                        label="Team Size (Event Rule) *"
                        name="teamSize"
                        value={formData.teamSize}
                        disabled={isTeamSizeLocked}
                        onChange={(e) =>
                          handleTeamSizeSelectChange(parseInt(e.target.value, 10))
                        }
                        icon={Users}
                        labelRight={
                          activeEventObj && (
                            <span className="text-[10px] font-mono text-[#64748b] shrink-0">
                              {isTeamSizeLocked ? 'Auto-Locked' : 'Rule Applied'}
                            </span>
                          )
                        }
                      >
                        {activeEventObj ? (
                          activeEventObj.allowedSizes.map((sz) => (
                            <option key={sz} value={sz.toString()}>
                              {sz === 1
                                ? 'Solo (1 Member)'
                                : `${sz} Members (Incl. Leader)`}
                            </option>
                          ))
                        ) : (
                          <option value="1">Choose event first</option>
                        )}
                      </StoneSelectField>

                      <StoneInputField
                        label="Team Name *"
                        name="teamName"
                        placeholder="E.g. Cyber Guardians"
                        value={formData.teamName}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        error={fieldErrors.teamName}
                        touched={touched.teamName}
                        icon={Users}
                      />

                      <StoneInputField
                        label="Leader Full Name *"
                        name="leaderName"
                        placeholder="E.g. Aman Gupta"
                        value={formData.leaderName}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        error={fieldErrors.leaderName}
                        touched={touched.leaderName}
                        icon={User}
                      />

                      <StoneInputField
                        label="Leader Email *"
                        name="leaderEmail"
                        type="email"
                        placeholder="captain@college.edu"
                        value={formData.leaderEmail}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        error={fieldErrors.leaderEmail}
                        touched={touched.leaderEmail}
                        icon={Mail}
                        labelRight={
                          isLeaderEmailVerified ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#006064] bg-[#a6e3d8]/45 border border-[#006064]/25 px-2 py-0.5 rounded shrink-0">
                              <CheckCircle2 size={10} />
                              <span>Verified</span>
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono font-bold text-[#b45309] bg-amber-50 border border-amber-300/60 px-2 py-0.5 rounded shrink-0">
                              OTP Required
                            </span>
                          )
                        }
                      />

                      <StoneInputField
                        label="Calling Phone *"
                        name="leaderMobile"
                        type="tel"
                        maxLength="10"
                        placeholder="10-digit calling number"
                        value={formData.leaderMobile}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        error={fieldErrors.leaderMobile}
                        touched={touched.leaderMobile}
                        icon={Phone}
                      />

                      <StoneInputField
                        label="WhatsApp *"
                        name="leaderWhatsapp"
                        type="tel"
                        maxLength="10"
                        placeholder="10-digit WhatsApp"
                        value={formData.leaderWhatsapp}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        error={fieldErrors.leaderWhatsapp}
                        touched={touched.leaderWhatsapp}
                        icon={Phone}
                        labelRight={
                          <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#223668] cursor-pointer select-none shrink-0">
                            <input
                              type="checkbox"
                              checked={sameAsCalling}
                              onChange={handleSameAsCallingToggle}
                              className="w-3.5 h-3.5 rounded border-[#9e9e9e] text-[#223668] bg-white cursor-pointer"
                            />
                            <span>Same</span>
                          </label>
                        }
                      />

                      {/* Step 1 Mandatory Leader Email Alphanumeric OTP Verification */}
                      <div
                        className={`sm:col-span-2 lg:col-span-4 rounded-xl border p-3.5 transition-colors ${
                          isLeaderEmailVerified
                            ? 'bg-[#f0fdf9] border-[#006064]/35'
                            : touched.leaderOtp && fieldErrors.leaderOtp
                            ? 'bg-red-50/60 border-red-400'
                            : 'bg-[#f5f6fa] border-[#223668]/20'
                        }`}
                      >
                        {isLeaderEmailVerified ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2.5 text-[#006064] font-bold">
                              <CheckCircle2 size={18} className="shrink-0" />
                              <span>
                                Leader Email Verified:{' '}
                                <span className="font-mono text-[#223668]">
                                  {formData.leaderVerifiedEmail}
                                </span>
                              </span>
                            </div>
                            <span className="text-[11px] font-mono font-semibold text-[#006064]">
                              Alphanumeric OTP Confirmed
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="text-left space-y-0.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#223668]">
                                <KeyRound size={13} className="text-[#c88c32] shrink-0" />
                                <span>Leader Email Verification Required (Alphanumeric OTP) *</span>
                              </div>
                              <p className="text-[11px] text-[#4a5568]">
                                {otpSentToEmail === normalizedLeaderEmail && normalizedLeaderEmail
                                  ? `Enter the 6-character alphanumeric OTP sent to ${normalizedLeaderEmail}.`
                                  : 'Send a 6-character alphanumeric OTP to your Leader Email to unlock Step 2.'}
                              </p>
                              {touched.leaderOtp && fieldErrors.leaderOtp && (
                                <p className="text-[10px] text-red-600 font-bold uppercase tracking-wider pt-0.5">
                                  {fieldErrors.leaderOtp}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={
                                  otpSending ||
                                  otpCooldown > 0 ||
                                  !siteSettings.registrationOpen
                                }
                                onClick={handleSendLeaderOtp}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#223668] hover:bg-[#16203a] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {otpSending ? (
                                  <>
                                    <Loader2 size={13} className="animate-spin" />
                                    <span>Sending...</span>
                                  </>
                                ) : (
                                  <>
                                    <Send size={13} />
                                    <span>
                                      {otpCooldown > 0
                                        ? `Resend (${otpCooldown}s)`
                                        : otpSentToEmail === normalizedLeaderEmail &&
                                          normalizedLeaderEmail
                                        ? 'Resend OTP'
                                        : 'Send OTP'}
                                    </span>
                                  </>
                                )}
                              </button>

                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  name="leaderOtp"
                                  maxLength={6}
                                  autoComplete="one-time-code"
                                  placeholder="OTP (e.g. A7K9P2)"
                                  value={otpCode}
                                  onChange={(e) => {
                                    const cleaned = e.target.value
                                      .replace(/[^a-zA-Z0-9]/g, '')
                                      .toUpperCase()
                                      .slice(0, 6);
                                    setOtpCode(cleaned);
                                    setFieldErrors((prev) => ({ ...prev, leaderOtp: '' }));
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleVerifyLeaderOtp();
                                    }
                                  }}
                                  className="w-36 px-3 py-2 rounded-lg border border-[#9e9e9e] bg-white font-mono text-xs sm:text-sm font-bold tracking-[0.18em] uppercase text-[#223668] placeholder:tracking-normal placeholder:font-sans placeholder:font-normal placeholder:normal-case focus:border-[#223668] focus:ring-2 focus:ring-[#223668]/20 outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={otpVerifying || otpCode.length !== 6}
                                  onClick={handleVerifyLeaderOtp}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#c88c32] hover:bg-[#b57b28] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {otpVerifying ? (
                                    <>
                                      <Loader2 size={13} className="animate-spin" />
                                      <span>Checking...</span>
                                    </>
                                  ) : (
                                    <>
                                      <Check size={13} />
                                      <span>Verify OTP</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      <StoneSelectField
                        label="College / University *"
                        name="college"
                        value={formData.college}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        error={fieldErrors.college}
                        touched={touched.college}
                        icon={Globe}
                      >
                        <option value="">Select College</option>
                        {COLLEGES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </StoneSelectField>

                      <StoneSelectField
                        label="Degree / Course *"
                        name="course"
                        value={formData.course}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        error={fieldErrors.course}
                        touched={touched.course}
                        icon={GraduationCap}
                      >
                        <option value="">Select Course</option>
                        {COURSES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </StoneSelectField>

                      <StoneSelectField
                        label="Branch / Dept *"
                        name="branch"
                        value={formData.branch}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        error={fieldErrors.branch}
                        touched={touched.branch}
                        icon={Binary}
                      >
                        <option value="">Select Branch</option>
                        {BRANCHES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </StoneSelectField>

                      <StoneSelectField
                        label="Academic Year *"
                        name="year"
                        value={formData.year}
                        onChange={handleInputChange}
                        onBlur={handleBlur}
                        error={fieldErrors.year}
                        touched={touched.year}
                        icon={Target}
                      >
                        <option value="">Select Year</option>
                        {YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </StoneSelectField>

                      {formData.college === 'OTHER' && (
                        <StoneInputField
                          label="Specify College / Institute Name *"
                          name="customCollege"
                          placeholder="Full name of your College / University"
                          value={formData.customCollege}
                          onChange={handleInputChange}
                          onBlur={handleBlur}
                          error={fieldErrors.customCollege}
                          touched={touched.customCollege}
                          icon={Globe}
                          className="sm:col-span-2 lg:col-span-4"
                        />
                      )}

                      <StonePhotoUploadField
                        label="Team Leader Profile Photo *"
                        name="leaderPhoto"
                        value={formData.leaderPhoto}
                        uploading={Boolean(uploadingPhotos.leader)}
                        error={fieldErrors.leaderPhoto}
                        touched={touched.leaderPhoto}
                        onFileSelect={handleLeaderPhotoSelect}
                        onRemove={handleLeaderPhotoRemove}
                        hint="Clear solo portrait • JPG, PNG, WEBP (Auto-cropped & compressed)"
                        className="sm:col-span-2 lg:col-span-4"
                      />
                    </div>

                    {formData.event === PROJECT_EXHIBITION_EVENT && (
                      <div className="p-4 sm:p-5 rounded-xl bg-[#f5f6fa] border border-[#223668]/20 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#223668]/12">
                          <div>
                            <div className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#c88c32]">
                              <Code2 size={13} />
                              <span>Project Exhibition Submission</span>
                            </div>
                            <h3 className="text-sm sm:text-base font-extrabold text-[#223668]">
                              Tell Us About Your Project
                            </h3>
                          </div>
                          <span className="text-[11px] font-mono font-semibold text-[#006064] bg-[#a6e3d8]/35 border border-[#006064]/20 px-2.5 py-1 rounded-full">
                            Editable in Student Dashboard before 20 Feb 2027
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <StoneInputField
                            label="Title of Project *"
                            icon={Code2}
                            name="projectTitle"
                            type="text"
                            maxLength={150}
                            placeholder="e.g., Smart Campus Energy Optimizer"
                            value={formData.projectTitle}
                            onChange={handleInputChange}
                            touched={touched.projectTitle}
                            error={fieldErrors.projectTitle}
                          />

                          <StoneSelectField
                            label="Project Domain *"
                            icon={Cpu}
                            name="projectDomain"
                            value={formData.projectDomain}
                            onChange={handleInputChange}
                            touched={touched.projectDomain}
                            error={fieldErrors.projectDomain}
                          >
                            <option value="">-- Select Project Domain --</option>
                            {PROJECT_DOMAINS.map((domainName) => (
                              <option key={domainName} value={domainName}>
                                {domainName}
                              </option>
                            ))}
                            <option value="Other">Other (Type Manually)</option>
                          </StoneSelectField>

                          {formData.projectDomain === 'Other' && (
                            <StoneInputField
                              label="Specify Custom Domain *"
                              icon={Cpu}
                              name="customProjectDomain"
                              type="text"
                              maxLength={100}
                              placeholder="Enter your project domain manually (e.g., Blockchain, IoT)"
                              value={formData.customProjectDomain}
                              onChange={handleInputChange}
                              touched={touched.customProjectDomain}
                              error={fieldErrors.customProjectDomain}
                              className="sm:col-span-2"
                            />
                          )}

                          <StoneTextareaField
                            label="Description of Project *"
                            icon={FileText}
                            name="projectDescription"
                            rows={3}
                            maxLength={2000}
                            placeholder="Briefly describe the problem solved, architecture, tech stack, and impact (15 - 2000 characters)..."
                            value={formData.projectDescription}
                            onChange={handleInputChange}
                            touched={touched.projectDescription}
                            error={fieldErrors.projectDescription}
                            labelRight={
                              <span className="text-[10px] font-mono text-[#64748b]">
                                {(formData.projectDescription || '').trim().length}/2000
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
                            value={formData.projectGithubUrl}
                            onChange={handleInputChange}
                            touched={touched.projectGithubUrl}
                            error={fieldErrors.projectGithubUrl}
                            className="sm:col-span-2"
                          />

                          <StoneInputField
                            label="Live URL (Optional)"
                            icon={Globe}
                            name="projectLiveUrl"
                            type="url"
                            maxLength={500}
                            placeholder="https://your-live-project-demo.vercel.app"
                            value={formData.projectLiveUrl}
                            onChange={handleInputChange}
                            touched={touched.projectLiveUrl}
                            error={fieldErrors.projectLiveUrl}
                          />

                          <StoneInputField
                            label="Project PPT or Demo Video URL (Optional)"
                            icon={Video}
                            name="projectPptOrDemoUrl"
                            type="url"
                            maxLength={500}
                            placeholder="https://drive.google.com/... or https://youtu.be/..."
                            value={formData.projectPptOrDemoUrl}
                            onChange={handleInputChange}
                            touched={touched.projectPptOrDemoUrl}
                            error={fieldErrors.projectPptOrDemoUrl}
                          />
                        </div>
                      </div>
                    )}

                    {activeEventObj && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4a5568]">
                        <span>
                          <strong className="text-[#223668]">
                            {activeEventObj.label}:
                          </strong>{' '}
                          {activeEventObj.desc}
                        </span>
                        <span className="font-mono font-semibold text-[#176b9b]">
                          Rule: {activeEventObj.badge} • Max 2 Events/Member
                        </span>
                      </div>
                    )}
                  </Motion.div>
                )}

                {step === 1 && (
                  <Motion.div
                    key="step1"
                    initial={{ opacity: 0, x: -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 18 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-4"
                  >
                    <div className="p-3.5 sm:p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-[#223668] rounded-lg text-[#dec8a0] shrink-0">
                          <Users size={18} />
                        </div>
                        <div className="text-left">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-[#176b9b] font-bold block">
                            Event: {activeEventObj?.label || 'Selected Event'} (
                            {activeEventObj?.badge || 'Rule Applied'})
                          </span>
                          <h3 className="text-sm sm:text-base font-bold text-[#223668]">
                            Team Roster (Unique Email &amp; Mobile • Max 2 Events Each)
                          </h3>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {activeEventObj?.allowedSizes.map((size) => {
                          const isCurrent = parseInt(formData.teamSize, 10) === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              onClick={() => handleTeamSizeSelectChange(size)}
                              className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                                isCurrent
                                  ? 'bg-[#223668] text-white shadow-xs'
                                  : 'bg-white border border-[#223668]/20 text-[#223668] hover:bg-[#f2e8d9]/60'
                              }`}
                            >
                              {size === 1 ? 'Solo (1)' : `${size} Members`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {parseInt(formData.teamSize, 10) === 1 ? (
                      <div className="p-6 sm:p-8 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 text-center space-y-2">
                        <div className="w-12 h-12 mx-auto rounded-full bg-[#223668] flex items-center justify-center text-[#dec8a0]">
                          <User size={24} />
                        </div>
                        <h4 className="text-base font-bold text-[#223668]">
                          Solo Participant Format
                        </h4>
                        <p className="text-xs sm:text-sm text-[#4a5568] max-w-md mx-auto">
                          Team Leader (
                          <strong className="text-[#176b9b]">
                            {formData.leaderName || 'You'}
                          </strong>
                          ) participates individually. Click &quot;Continue&quot; to
                          review and complete your registration.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {formData.members.map((member, idx) => (
                          <Motion.div
                            key={idx}
                            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.28, delay: idx * 0.05 }}
                            className="p-3.5 sm:p-4 rounded-xl bg-[#f5f6fa] border border-[#223668]/15 hover:border-[#223668]/35 transition-colors space-y-3"
                          >
                            <div className="flex items-center gap-2 text-[#223668] font-bold text-xs uppercase tracking-wider font-mono">
                              <span className="w-5 h-5 rounded bg-[#223668] text-white flex items-center justify-center text-[11px]">
                                {idx + 2}
                              </span>
                              <span>Teammate {idx + 2} (Kept in Email CC)</span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <StoneInputField
                                label="Full Name *"
                                name={`members.${idx}.name`}
                                placeholder="E.g. Priyanshu Singh"
                                value={member.name}
                                onChange={(e) =>
                                  handleMemberChange(idx, 'name', e.target.value)
                                }
                                error={fieldErrors[`members.${idx}.name`]}
                                touched={touched[`members.${idx}.name`]}
                                icon={User}
                              />
                              <StoneInputField
                                label="Email Address *"
                                name={`members.${idx}.email`}
                                type="email"
                                placeholder="teammate@college.edu"
                                value={member.email}
                                onChange={(e) =>
                                  handleMemberChange(idx, 'email', e.target.value)
                                }
                                error={fieldErrors[`members.${idx}.email`]}
                                touched={touched[`members.${idx}.email`]}
                                icon={Mail}
                              />
                              <StoneInputField
                                label="Mobile Number *"
                                name={`members.${idx}.mobile`}
                                type="tel"
                                maxLength="10"
                                placeholder="10-digit mobile"
                                value={member.mobile || ''}
                                onChange={(e) =>
                                  handleMemberChange(
                                    idx,
                                    'mobile',
                                    e.target.value.replace(/\D/g, '').slice(0, 10)
                                  )
                                }
                                error={fieldErrors[`members.${idx}.mobile`]}
                                touched={touched[`members.${idx}.mobile`]}
                                icon={Phone}
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                              <StoneSelectField
                                label="College / Institution"
                                name={`members.${idx}.college`}
                                value={member.college || formData.college || ''}
                                onChange={(e) =>
                                  handleMemberChange(idx, 'college', e.target.value)
                                }
                                icon={Globe}
                              >
                                <option value="">Same as Team Leader</option>
                                {COLLEGES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </StoneSelectField>
                              <StoneSelectField
                                label="Course"
                                name={`members.${idx}.course`}
                                value={member.course || formData.course || ''}
                                onChange={(e) =>
                                  handleMemberChange(idx, 'course', e.target.value)
                                }
                                icon={GraduationCap}
                              >
                                <option value="">Same as Team Leader</option>
                                {COURSES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </StoneSelectField>
                              <StoneSelectField
                                label="Academic Year"
                                name={`members.${idx}.year`}
                                value={member.year || formData.year || ''}
                                onChange={(e) =>
                                  handleMemberChange(idx, 'year', e.target.value)
                                }
                                icon={Target}
                              >
                                <option value="">Same as Team Leader</option>
                                {YEARS.map((y) => (
                                  <option key={y} value={y}>
                                    {y}
                                  </option>
                                ))}
                              </StoneSelectField>
                            </div>

                            <StonePhotoUploadField
                              label={`Teammate ${idx + 2} Profile Photo *`}
                              name={`members.${idx}.photo`}
                              value={member.photo || ''}
                              uploading={Boolean(uploadingPhotos[`member-${idx}`])}
                              error={fieldErrors[`members.${idx}.photo`]}
                              touched={touched[`members.${idx}.photo`]}
                              onFileSelect={(file) => handleMemberPhotoSelect(idx, file)}
                              onRemove={() => handleMemberPhotoRemove(idx)}
                              hint="Clear solo portrait • JPG, PNG, WEBP (Auto-cropped & compressed)"
                            />
                          </Motion.div>
                        ))}
                      </div>
                    )}
                  </Motion.div>
                )}

                {step === 2 && (
                  <Motion.div
                    key="step2"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                      <div className="bg-[#f5f6fa] border border-[#223668]/15 rounded-xl p-4 sm:p-5 space-y-2.5 text-xs sm:text-sm">
                        <div className="flex items-center justify-between gap-2.5 pb-2 border-b border-[#223668]/12">
                          <div className="flex items-center gap-2">
                            <Trophy size={16} className="text-[#c88c32]" />
                            <span className="font-bold text-[#223668] uppercase tracking-wider">
                              {activeEventObj?.label || formData.event}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(0)}
                            className="text-[11px] font-mono text-[#176b9b] font-semibold underline hover:text-[#223668] cursor-pointer"
                          >
                            Edit Info
                          </button>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[#223668]/10">
                          <span className="text-[#64748b]">Team Name:</span>
                          <span className="text-[#223668] font-bold">
                            {formData.teamName}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[#223668]/10">
                          <span className="text-[#64748b]">
                            Team Size (Inc. Leader):
                          </span>
                          <span className="text-[#223668] font-bold">
                            {formData.teamSize} Member(s)
                          </span>
                        </div>
                        <div className="flex justify-between items-center gap-3 py-1.5 border-b border-[#223668]/10">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {formData.leaderPhoto && (
                              <img
                                src={formData.leaderPhoto}
                                alt={formData.leaderName || 'Leader'}
                                className="w-10 h-10 rounded-lg object-cover border border-[#c88c32]/60 shrink-0"
                              />
                            )}
                            <span className="text-[#64748b]">Leader:</span>
                          </div>
                          <span className="text-[#223668] font-semibold text-right truncate">
                            {formData.leaderName} ({formData.leaderEmail})
                          </span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-[#64748b]">College:</span>
                          <span className="text-[#223668] font-semibold truncate max-w-[200px]">
                            {formData.college === 'OTHER'
                              ? formData.customCollege
                              : formData.college}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {formData.event === PROJECT_EXHIBITION_EVENT && (
                          <div className="bg-[#f5f6fa] border border-[#223668]/15 rounded-xl p-4 space-y-2 text-xs">
                            <div className="flex items-center justify-between text-xs font-bold text-[#223668] uppercase tracking-wider">
                              <span className="inline-flex items-center gap-2">
                                <Code2 size={15} className="text-[#c88c32]" />
                                <span>Project Exhibition Details</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setStep(0)}
                                className="text-[11px] font-mono text-[#176b9b] underline hover:text-[#223668] cursor-pointer normal-case tracking-normal"
                              >
                                Edit Project
                              </button>
                            </div>
                            <div className="space-y-1.5 text-[#223668]">
                              <div className="flex justify-between gap-2">
                                <span className="text-[#64748b]">Title:</span>
                                <span className="font-bold text-right truncate">{formData.projectTitle}</span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span className="text-[#64748b]">Domain:</span>
                                <span className="font-semibold text-right">
                                  {formData.projectDomain === 'Other'
                                    ? formData.customProjectDomain
                                    : formData.projectDomain}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#475569] bg-white border border-[#223668]/10 rounded p-2 line-clamp-3">
                                {formData.projectDescription}
                              </div>
                              <div className="flex flex-wrap gap-2 pt-0.5 text-[11px]">
                                <a
                                  href={formData.projectGithubUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#176b9b] font-semibold underline truncate max-w-full"
                                >
                                  <Link2 size={12} /> GitHub Repo
                                </a>
                                {formData.projectLiveUrl?.trim() && (
                                  <a
                                    href={formData.projectLiveUrl.trim()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[#006064] font-semibold underline"
                                  >
                                    <Globe size={12} /> Live URL
                                  </a>
                                )}
                                {formData.projectPptOrDemoUrl?.trim() && (
                                  <a
                                    href={formData.projectPptOrDemoUrl.trim()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[#223668] font-semibold underline"
                                  >
                                    <Video size={12} /> PPT / Demo
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="bg-[#f5f6fa] border border-[#223668]/15 rounded-xl p-4 space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold text-[#223668] uppercase tracking-wider">
                            <span className="inline-flex items-center gap-2">
                              <Users size={15} className="text-[#176b9b]" />
                              <span>
                                Teammates Roster ({formData.members.length})
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setStep(1)}
                              className="text-[11px] font-mono text-[#176b9b] underline hover:text-[#223668] cursor-pointer normal-case tracking-normal"
                            >
                              Edit Team
                            </button>
                          </div>
                          {formData.members.length === 0 ? (
                            <p className="text-xs text-[#64748b]">
                              Solo Entry — Confirmation sent to Team Leader.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {formData.members.map((m, i) => (
                                <div
                                  key={i}
                                  className="p-2 rounded bg-white border border-[#223668]/12 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    {m.photo && (
                                      <img
                                        src={m.photo}
                                        alt={m.name}
                                        className="w-7 h-7 rounded-md object-cover border border-[#223668]/20 shrink-0"
                                      />
                                    )}
                                    <span className="font-bold text-[#223668] truncate">
                                      {m.name}
                                    </span>
                                  </div>
                                  <span className="text-[#176b9b] font-mono truncate">
                                    {m.email} • {m.mobile}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="p-3.5 rounded-xl bg-[#a6e3d8]/30 border border-[#006064]/25 flex items-start gap-2.5 text-xs text-[#223668]">
                          <CheckCircle2
                            size={18}
                            className="text-[#006064] shrink-0 mt-0.5"
                          />
                          <span>
                            Single official pass email goes <strong>TO</strong>{' '}
                            <span className="text-[#006064] font-semibold">
                              {formData.leaderEmail}
                            </span>{' '}
                            with all teammates kept in <strong>CC</strong>.
                          </span>
                        </div>
                      </div>
                    </div>
                  </Motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Compact Footer Controls */}
            <div className="px-4 sm:px-7 py-3.5 border-t border-[#223668]/12 bg-[#f5f6fa] flex flex-col sm:flex-row justify-between items-center gap-3">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep((prev) => prev - 1)}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-white hover:bg-[#f2e8d9]/60 border border-[#223668]/25 text-[#223668] font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <ChevronLeft size={16} />
                  <span>Back</span>
                </button>
              ) : (
                <span className="text-[11px] font-mono text-[#64748b] hidden sm:inline">
                  Free Entry • CROSSROADS 2k27 Pass &amp; Auto-Saved Draft
                </span>
              )}

              {step < STEPS.length - 1 ? (
                <SpecularButton
                  type="submit"
                  disabled={checkingStep}
                  className="w-full sm:w-auto px-8 py-2.5 sm:py-3 rounded-lg bg-[#223668] hover:bg-[#16203a] text-white font-bold text-xs uppercase tracking-wider shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {checkingStep ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue</span>
                      <ChevronRight size={16} />
                    </>
                  )}
                </SpecularButton>
              ) : (
                <SpecularButton
                  ref={submitBtnRef}
                  type="submit"
                  disabled={loading || !siteSettings.registrationOpen}
                  className="w-full sm:w-auto px-9 py-2.5 sm:py-3 rounded-lg bg-[#006064] hover:bg-[#004c4f] text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Registering Team...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Registration</span>
                      <Check size={16} />
                    </>
                  )}
                </SpecularButton>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Auto-dismissing Bottom Error Toast */}
      <AnimatePresence>
        {error && (
          <Motion.div
            initial={{ opacity: 0, y: 36, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            className="fixed bottom-6 sm:bottom-10 left-1/2 -translate-x-1/2 z-[210] w-full max-w-md px-4"
          >
            <div className="bg-red-700 border border-red-400 p-4 rounded-xl flex items-center gap-3 shadow-2xl">
              <AlertCircle size={20} className="text-red-400 shrink-0" />
              <p className="text-white text-xs sm:text-sm font-semibold flex-1 text-left">
                {error}
              </p>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Dismiss error"
                className="p-1 text-white/60 hover:text-white transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>

      <RegistrationSuccessModal
        registeredDetails={registeredDetails}
        launchOrigin={launchOrigin}
        copiedField={copiedField}
        onCopy={handleCopy}
        onNavigateEvents={() => navigate('/events')}
        onNavigateDashboard={() => navigate('/student/login')}
      />

      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
    </main>
  );
};

export default EventRegistration;
