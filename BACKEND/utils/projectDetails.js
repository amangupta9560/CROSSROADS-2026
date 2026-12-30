const PROJECT_EXHIBITION_EVENT = 'project-exhibition';

const PROJECT_DOMAINS = [
  'AI & ML',
  'Full Stack',
  'Frontend Development',
  'Python Programming',
  'App Development',
  'Automations'
];

// Strictly before 20th Feb 2027 (up to 19 Feb 2027, 11:59:59 PM IST)
const DEFAULT_PROJECT_DETAILS_DEADLINE_IST = '2027-02-19T23:59:59+05:30';

const asCleanString = (val) => (typeof val === 'string' ? val.trim() : '');

/**
 * Resolve authoritative project details edit deadline from SiteSetting with safe fallback.
 */
const resolveProjectDetailsDeadline = (settings = {}) => {
  const raw = settings?.rsvpConfig?.projectDetailsDeadlineIst;
  const parsed = raw ? new Date(raw) : null;
  if (parsed && !Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  return new Date(DEFAULT_PROJECT_DETAILS_DEADLINE_IST);
};

/**
 * Check whether student leaders may add/edit Project Exhibition details at `nowInput`.
 */
const canEditProjectDetails = (settings = {}, nowInput = new Date()) => {
  const nowMs = (nowInput instanceof Date ? nowInput : new Date(nowInput)).getTime();
  const deadlineMs = resolveProjectDetailsDeadline(settings).getTime();
  return !Number.isNaN(nowMs) && !Number.isNaN(deadlineMs) && nowMs <= deadlineMs;
};

/**
 * Validate standard http/https URL safely (rejecting javascript:/data:/malformed URLs).
 */
const isValidHttpUrl = (rawUrl) => {
  const clean = asCleanString(rawUrl);
  if (!clean) return false;
  try {
    const parsed = new URL(clean);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
};

/**
 * Validate mandatory GitHub URL (http/https targeting github.com / gist.github.com with non-empty path).
 */
const isValidGitHubUrl = (rawUrl) => {
  const clean = asCleanString(rawUrl);
  if (!isValidHttpUrl(clean)) return false;
  try {
    const parsed = new URL(clean);
    const hostOk = /^(www\.|gist\.)?github\.com$/i.test(parsed.hostname);
    const hasPath = parsed.pathname.split('/').filter(Boolean).length >= 1;
    return hostOk && hasPath;
  } catch {
    return false;
  }
};

/**
 * Uniformly validate & sanitize Project Exhibition submission/edit payloads from
 * public registration (`projectDetails` or flat keys) and Student Dashboard edits.
 */
const validateProjectDetailsPayload = (body = {}) => {
  const src =
    body?.projectDetails && typeof body.projectDetails === 'object' && !Array.isArray(body.projectDetails)
      ? body.projectDetails
      : body && typeof body === 'object'
        ? body
        : {};

  const title = asCleanString(src.title ?? src.projectTitle);
  const description = asCleanString(src.description ?? src.projectDescription);
  const rawDomain = asCleanString(src.domain ?? src.projectDomain);
  const rawCustomDomain = asCleanString(src.customDomain ?? src.customProjectDomain);
  const githubUrl = asCleanString(src.githubUrl ?? src.projectGithubUrl);
  const liveUrl = asCleanString(src.liveUrl ?? src.projectLiveUrl);
  const pptOrDemoUrl = asCleanString(src.pptOrDemoUrl ?? src.projectPptOrDemoUrl);

  if (title.length < 3 || title.length > 150) {
    return {
      ok: false,
      field: 'projectTitle',
      message: 'Project title is required (3 to 150 characters).'
    };
  }

  if (description.length < 15 || description.length > 2000) {
    return {
      ok: false,
      field: 'projectDescription',
      message: 'Project description is required (15 to 2000 characters).'
    };
  }

  let resolvedDomain = rawDomain;
  if (!rawDomain) {
    return {
      ok: false,
      field: 'projectDomain',
      message: 'Please select your project domain.'
    };
  }

  if (rawDomain.toLowerCase() === 'other') {
    if (rawCustomDomain.length < 2 || rawCustomDomain.length > 100) {
      return {
        ok: false,
        field: 'customProjectDomain',
        message: 'Please specify your project domain (2 to 100 characters).'
      };
    }
    resolvedDomain = rawCustomDomain;
  } else {
    const matchedPreset = PROJECT_DOMAINS.find(
      (d) => d.toLowerCase() === rawDomain.toLowerCase()
    );
    if (matchedPreset) {
      resolvedDomain = matchedPreset;
    } else if (rawDomain.length < 2 || rawDomain.length > 100) {
      return {
        ok: false,
        field: 'projectDomain',
        message: 'Project domain must be between 2 and 100 characters.'
      };
    }
  }

  if (!githubUrl || !isValidGitHubUrl(githubUrl)) {
    return {
      ok: false,
      field: 'projectGithubUrl',
      message: 'A valid GitHub repository URL (https://github.com/...) is mandatory.'
    };
  }

  if (liveUrl && !isValidHttpUrl(liveUrl)) {
    return {
      ok: false,
      field: 'projectLiveUrl',
      message: 'Live URL must be a valid http:// or https:// link.'
    };
  }

  if (pptOrDemoUrl && !isValidHttpUrl(pptOrDemoUrl)) {
    return {
      ok: false,
      field: 'projectPptOrDemoUrl',
      message: 'Project PPT / Demo Video link must be a valid http:// or https:// URL.'
    };
  }

  return {
    ok: true,
    cleaned: {
      title,
      description,
      domain: resolvedDomain.slice(0, 100),
      githubUrl: githubUrl.slice(0, 500),
      liveUrl: liveUrl.slice(0, 500),
      pptOrDemoUrl: pptOrDemoUrl.slice(0, 500)
    }
  };
};

module.exports = {
  PROJECT_EXHIBITION_EVENT,
  PROJECT_DOMAINS,
  DEFAULT_PROJECT_DETAILS_DEADLINE_IST,
  resolveProjectDetailsDeadline,
  canEditProjectDetails,
  isValidHttpUrl,
  isValidGitHubUrl,
  validateProjectDetailsPayload
};
