export const PROJECT_EXHIBITION_EVENT = 'project-exhibition';

export const PROJECT_DOMAINS = [
  'AI & ML',
  'Full Stack',
  'Frontend Development',
  'Python Programming',
  'App Development',
  'Automations',
];

export const PROJECT_DETAILS_DEADLINE_DISPLAY = 'Before 20 Feb 2027 (up to 19 Feb 2027, 11:59 PM IST)';

const asTrimmed = (val) => (typeof val === 'string' ? val.trim() : '');

export const isValidHttpUrl = (rawUrl) => {
  const clean = asTrimmed(rawUrl);
  if (!clean) return false;
  try {
    const parsed = new URL(clean);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
};

export const isValidGitHubUrl = (rawUrl) => {
  const clean = asTrimmed(rawUrl);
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

export const splitProjectDomainForForm = (savedDomain) => {
  const clean = asTrimmed(savedDomain);
  if (!clean) {
    return { projectDomain: '', customProjectDomain: '' };
  }
  const matchedPreset = PROJECT_DOMAINS.find(
    (d) => d.toLowerCase() === clean.toLowerCase()
  );
  if (matchedPreset) {
    return { projectDomain: matchedPreset, customProjectDomain: '' };
  }
  return { projectDomain: 'Other', customProjectDomain: clean };
};

export const projectDetailsToFormState = (projectDetails = {}) => {
  const { projectDomain, customProjectDomain } = splitProjectDomainForForm(projectDetails?.domain);
  return {
    projectTitle: asTrimmed(projectDetails?.title),
    projectDescription: asTrimmed(projectDetails?.description),
    projectDomain,
    customProjectDomain,
    projectGithubUrl: asTrimmed(projectDetails?.githubUrl),
    projectLiveUrl: asTrimmed(projectDetails?.liveUrl),
    projectPptOrDemoUrl: asTrimmed(projectDetails?.pptOrDemoUrl),
  };
};

export const buildProjectDetailsPayload = (formValues = {}) => ({
  title: asTrimmed(formValues.projectTitle),
  description: asTrimmed(formValues.projectDescription),
  domain: asTrimmed(formValues.projectDomain),
  customDomain: asTrimmed(formValues.customProjectDomain),
  githubUrl: asTrimmed(formValues.projectGithubUrl),
  liveUrl: asTrimmed(formValues.projectLiveUrl),
  pptOrDemoUrl: asTrimmed(formValues.projectPptOrDemoUrl),
});

export const validateProjectField = (name, value, context = {}) => {
  const trimmed = asTrimmed(value);
  switch (name) {
    case 'projectTitle':
      if (!trimmed) return 'Project title is required';
      if (trimmed.length < 3) return 'Project title must be at least 3 characters';
      if (trimmed.length > 150) return 'Project title cannot exceed 150 characters';
      return '';

    case 'projectDescription':
      if (!trimmed) return 'Project description is required';
      if (trimmed.length < 15) return 'Please describe your project in at least 15 characters';
      if (trimmed.length > 2000) return 'Project description cannot exceed 2000 characters';
      return '';

    case 'projectDomain':
      return trimmed ? '' : 'Please select your project domain';

    case 'customProjectDomain':
      if (context.projectDomain === 'Other') {
        if (!trimmed) return 'Please enter your project domain manually';
        if (trimmed.length < 2) return 'Custom domain must be at least 2 characters';
        if (trimmed.length > 100) return 'Custom domain cannot exceed 100 characters';
      }
      return '';

    case 'projectGithubUrl':
      if (!trimmed) return 'GitHub repository URL is mandatory';
      if (!isValidGitHubUrl(trimmed)) {
        return 'Enter a valid GitHub link (e.g., https://github.com/username/repo)';
      }
      return '';

    case 'projectLiveUrl':
      if (trimmed && !isValidHttpUrl(trimmed)) {
        return 'Enter a valid http:// or https:// Live URL';
      }
      return '';

    case 'projectPptOrDemoUrl':
      if (trimmed && !isValidHttpUrl(trimmed)) {
        return 'Enter a valid http:// or https:// PPT or Demo Video link';
      }
      return '';

    default:
      return '';
  }
};

export const PROJECT_FORM_FIELDS = [
  'projectTitle',
  'projectDescription',
  'projectDomain',
  'customProjectDomain',
  'projectGithubUrl',
  'projectLiveUrl',
  'projectPptOrDemoUrl',
];

export const validateAllProjectFields = (formValues = {}) => {
  const errors = {};
  PROJECT_FORM_FIELDS.forEach((field) => {
    const err = validateProjectField(field, formValues[field], formValues);
    if (err) {
      errors[field] = err;
    }
  });
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};
