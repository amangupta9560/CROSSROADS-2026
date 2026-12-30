const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-super-secret-key-crossroads-2027-unit-suite';

const EventTeam = require('../models/EventTeam');
const SiteSetting = require('../models/SiteSetting');
const TeamModificationLog = require('../models/TeamModificationLog');
const studentRoutes = require('../routes/studentRoutes');
const {
  PROJECT_EXHIBITION_EVENT,
  PROJECT_DOMAINS,
  DEFAULT_PROJECT_DETAILS_DEADLINE_IST,
  resolveProjectDetailsDeadline,
  canEditProjectDetails,
  isValidHttpUrl,
  isValidGitHubUrl,
  validateProjectDetailsPayload
} = require('../utils/projectDetails');
const { buildRegistrationFilterQuery } = require('../utils/queryBuilder');
const { generateRegistrationConfirmationHtml } = require('../utils/mailer');
const { buildFormattedRegistrationWorkbook } = require('../utils/excelReport');

test('validateProjectDetailsPayload accepts all 6 preset domains and Other custom domain', () => {
  PROJECT_DOMAINS.forEach((domain) => {
    const res = validateProjectDetailsPayload({
      title: 'Crossroads Smart Pavilion',
      description: 'An interactive smart pavilion tracking campus energy usage in real time.',
      domain,
      githubUrl: 'https://github.com/hiet-team/smart-pavilion',
      liveUrl: '',
      pptOrDemoUrl: ''
    });
    assert.equal(res.ok, true, `Expected ${domain} to validate cleanly`);
    assert.equal(res.cleaned.domain, domain);
    assert.equal(res.cleaned.githubUrl, 'https://github.com/hiet-team/smart-pavilion');
  });

  const customRes = validateProjectDetailsPayload({
    projectDetails: {
      title: 'Quantum Mesh Router',
      description: 'Simulated quantum key distribution topology for academic intranets.',
      domain: 'Other',
      customDomain: 'Quantum Networking',
      githubUrl: 'https://github.com/hiet-team/quantum-mesh',
      liveUrl: 'https://quantum-mesh.vercel.app',
      pptOrDemoUrl: 'https://drive.google.com/file/d/12345/view'
    }
  });
  assert.equal(customRes.ok, true);
  assert.equal(customRes.cleaned.domain, 'Quantum Networking');
  assert.equal(customRes.cleaned.liveUrl, 'https://quantum-mesh.vercel.app');
  assert.equal(customRes.cleaned.pptOrDemoUrl, 'https://drive.google.com/file/d/12345/view');
});

test('validateProjectDetailsPayload rejects invalid title, description, custom domain, and URLs', () => {
  assert.equal(
    validateProjectDetailsPayload({
      title: 'AB',
      description: 'Valid description above 15 characters.',
      domain: 'AI & ML',
      githubUrl: 'https://github.com/org/repo'
    }).field,
    'projectTitle'
  );

  assert.equal(
    validateProjectDetailsPayload({
      title: 'Valid Title',
      description: 'Too short',
      domain: 'AI & ML',
      githubUrl: 'https://github.com/org/repo'
    }).field,
    'projectDescription'
  );

  assert.equal(
    validateProjectDetailsPayload({
      title: 'Valid Title',
      description: 'Valid description above 15 characters.',
      domain: 'Other',
      customDomain: 'X',
      githubUrl: 'https://github.com/org/repo'
    }).field,
    'customProjectDomain'
  );

  assert.equal(
    validateProjectDetailsPayload({
      title: 'Valid Title',
      description: 'Valid description above 15 characters.',
      domain: 'Full Stack',
      githubUrl: 'https://gitlab.com/org/repo'
    }).field,
    'projectGithubUrl'
  );

  assert.equal(
    validateProjectDetailsPayload({
      title: 'Valid Title',
      description: 'Valid description above 15 characters.',
      domain: 'Full Stack',
      githubUrl: 'https://github.com/org/repo',
      liveUrl: 'javascript:alert(1)'
    }).field,
    'projectLiveUrl'
  );

  assert.equal(
    validateProjectDetailsPayload({
      title: 'Valid Title',
      description: 'Valid description above 15 characters.',
      domain: 'Full Stack',
      githubUrl: 'https://github.com/org/repo',
      pptOrDemoUrl: 'not-a-valid-url'
    }).field,
    'projectPptOrDemoUrl'
  );

  assert.equal(isValidHttpUrl('https://demo.site'), true);
  assert.equal(isValidHttpUrl('ftp://demo.site'), false);
  assert.equal(isValidGitHubUrl('https://github.com/user/repo'), true);
  assert.equal(isValidGitHubUrl('https://github.com/'), false);
});

test('canEditProjectDetails enforces cutoff strictly before 20 Feb 2027', () => {
  const defaultDeadline = resolveProjectDetailsDeadline({});
  assert.equal(defaultDeadline.getTime(), new Date(DEFAULT_PROJECT_DETAILS_DEADLINE_IST).getTime());

  assert.equal(canEditProjectDetails({}, '2027-02-19T23:59:59+05:30'), true);
  assert.equal(canEditProjectDetails({}, '2027-02-20T00:00:00+05:30'), false);

  const customSettings = {
    rsvpConfig: { projectDetailsDeadlineIst: '2027-02-21T23:59:59+05:30' }
  };
  assert.equal(canEditProjectDetails(customSettings, '2027-02-20T12:00:00+05:30'), true);
});

test('Mongoose schemas and studentRoutes support Project Exhibition workflow', () => {
  ['title', 'description', 'domain', 'githubUrl', 'liveUrl', 'pptOrDemoUrl'].forEach((subKey) => {
    assert.ok(
      EventTeam.schema.path(`projectDetails.${subKey}`),
      `Missing EventTeam.projectDetails.${subKey} schema path`
    );
  });

  const deadlinePath = SiteSetting.schema.path('rsvpConfig.projectDetailsDeadlineIst');
  assert.ok(deadlinePath, 'Missing SiteSetting.rsvpConfig.projectDetailsDeadlineIst');
  assert.equal(deadlinePath.defaultValue, '2027-02-19T23:59:59+05:30');

  const logTypes = TeamModificationLog.schema.path('modificationType').enumValues;
  assert.ok(logTypes.includes('project_details_updated'));

  const projectRoutes = studentRoutes.stack.filter(
    (layer) => layer.route && layer.route.path === '/registrations/:id/project'
  );
  assert.equal(projectRoutes.length, 2, 'Expected PATCH and PUT /registrations/:id/project routes');
  const methods = projectRoutes.flatMap((r) => Object.keys(r.route.methods));
  assert.ok(methods.includes('patch'));
  assert.ok(methods.includes('put'));
});

test('queryBuilder, mailer HTML, and Excel report expose Project Exhibition details', async () => {
  const mongoQuery = buildRegistrationFilterQuery({ search: 'Smart Campus' });
  const orKeys = (mongoQuery.$or || []).flatMap((cond) => Object.keys(cond));
  assert.ok(orKeys.includes('projectDetails.title'));
  assert.ok(orKeys.includes('projectDetails.domain'));

  const sampleProjectTeam = {
    teamId: 'HIET/CR/2027/099',
    teamName: 'NeuroGrid Innovators',
    event: PROJECT_EXHIBITION_EVENT,
    college: 'HIET Ghaziabad',
    branch: 'CSE',
    year: '3rd',
    teamSize: 2,
    status: 'verified',
    appliedAt: new Date('2027-01-15T10:00:00Z'),
    leader: {
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      mobile: '9876543210',
      whatsapp: '9876543210'
    },
    members: [
      {
        name: 'Priya Verma',
        email: 'priya@example.com',
        mobile: '9876543211'
      }
    ],
    projectDetails: {
      title: 'Smart Campus Microgrid Monitor',
      description: 'Real-time IoT and ML forecasting system for solar campus grids.',
      domain: 'AI & ML',
      githubUrl: 'https://github.com/hiet-innovators/microgrid-monitor',
      liveUrl: 'https://microgrid.example.com',
      pptOrDemoUrl: 'https://drive.google.com/file/d/demo123'
    }
  };

  const emailHtml = generateRegistrationConfirmationHtml(sampleProjectTeam);
  assert.match(emailHtml, /Smart Campus Microgrid Monitor/);
  assert.match(emailHtml, /AI &amp; ML/);
  assert.match(emailHtml, /https:\/\/github\.com\/hiet-innovators\/microgrid-monitor/);

  const workbook = await buildFormattedRegistrationWorkbook([sampleProjectTeam], 'Unit Test');
  const projectSheet = workbook.getWorksheet('Project Exhibition Projects');
  assert.ok(projectSheet, 'Expected Project Exhibition Projects worksheet in Excel export');
  let foundProjectRow = false;
  projectSheet.eachRow((row) => {
    const rowText = (row.values || []).join(' ');
    if (rowText.includes('Smart Campus Microgrid Monitor') && rowText.includes('AI & ML')) {
      foundProjectRow = true;
    }
  });
  assert.equal(foundProjectRow, true);
});
