import axios from 'axios';
import { COLLEGES } from '../Components/registration/registrationData.js';

export const STUDENT_TOKEN_KEY = 'studentToken';
export const STUDENT_META_KEY = 'studentMeta';
export const STUDENT_ACTIVE_TEAM_KEY = 'studentActiveTeamId';

export const DEFAULT_STUDENT_TEMP_PASSWORD = 'Crossroads@2027';

export const getBackendUrl = () =>
  (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/+$/, '');

export function saveStudentSession({ token, student, activeTeamId = '' }) {
  if (token) {
    sessionStorage.setItem(STUDENT_TOKEN_KEY, token);
  }
  if (student) {
    sessionStorage.setItem(STUDENT_META_KEY, JSON.stringify(student));
  }
  if (activeTeamId) {
    sessionStorage.setItem(STUDENT_ACTIVE_TEAM_KEY, activeTeamId);
  }
}

export function clearStudentSession() {
  sessionStorage.removeItem(STUDENT_TOKEN_KEY);
  sessionStorage.removeItem(STUDENT_META_KEY);
  sessionStorage.removeItem(STUDENT_ACTIVE_TEAM_KEY);
}

export function getStudentToken() {
  return sessionStorage.getItem(STUDENT_TOKEN_KEY) || '';
}

export function getStudentMeta() {
  try {
    const raw = sessionStorage.getItem(STUDENT_META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getStudentAuthHeaders() {
  const token = getStudentToken();
  return token ? { headers: { Authorization: `Bearer ${token}` } } : null;
}

export const studentApi = axios.create({
  timeout: 20000
});

studentApi.interceptors.request.use((config) => {
  const base = getBackendUrl();
  if (base && !config.url?.startsWith('http')) {
    config.baseURL = base;
  }
  const token = getStudentToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Evaluate exact real-time password strength and compliance checklist rules for Student Accounts.
 */
export function evaluatePasswordRules(password = '', confirmPassword = '') {
  const pwd = typeof password === 'string' ? password : '';
  const conf = typeof confirmPassword === 'string' ? confirmPassword : '';

  const checks = {
    minLength: pwd.length >= 8,
    hasUppercase: /[A-Z]/.test(pwd),
    hasLowercase: /[a-z]/.test(pwd),
    hasDigit: /[0-9]/.test(pwd),
    hasSpecial: /[^A-Za-z0-9\s]/.test(pwd),
    notDefault:
      pwd.length > 0 &&
      pwd !== DEFAULT_STUDENT_TEMP_PASSWORD &&
      pwd.toLowerCase() !== DEFAULT_STUDENT_TEMP_PASSWORD.toLowerCase(),
    matches: pwd.length > 0 && pwd === conf
  };

  const policyPassedCount = [
    checks.minLength,
    checks.hasUppercase,
    checks.hasLowercase,
    checks.hasDigit,
    checks.hasSpecial,
    checks.notDefault
  ].filter(Boolean).length;

  const strengthPercent = pwd.length === 0 ? 0 : Math.round((policyPassedCount / 6) * 100);
  let strengthLabel = 'Enter Password';
  let strengthColor = 'bg-slate-200';
  let strengthTextColor = 'text-[#64748b]';

  if (pwd.length > 0) {
    if (policyPassedCount <= 2) {
      strengthLabel = 'Weak';
      strengthColor = 'bg-red-500';
      strengthTextColor = 'text-red-600';
    } else if (policyPassedCount <= 4) {
      strengthLabel = 'Fair';
      strengthColor = 'bg-amber-500';
      strengthTextColor = 'text-amber-600';
    } else if (policyPassedCount === 5) {
      strengthLabel = 'Almost Ready';
      strengthColor = 'bg-[#0077be]';
      strengthTextColor = 'text-[#0077be]';
    } else {
      strengthLabel = 'Strong';
      strengthColor = 'bg-emerald-600';
      strengthTextColor = 'text-emerald-700';
    }
  }

  const allSatisfied = policyPassedCount === 6 && checks.matches;

  return {
    checks,
    strengthPercent,
    strengthLabel,
    strengthColor,
    strengthTextColor,
    allSatisfied
  };
}

/**
 * Split stored institution string cleanly into { collegeSelect, customCollege } using shared COLLEGES list.
 */
export function resolveCollegeFormState(storedCollege = '') {
  const clean = String(storedCollege || '').trim();
  if (!clean) {
    return { college: '', customCollege: '' };
  }
  if (COLLEGES.includes(clean) && clean !== 'OTHER') {
    return { college: clean, customCollege: '' };
  }
  return { college: 'OTHER', customCollege: clean === 'OTHER' ? '' : clean };
}
