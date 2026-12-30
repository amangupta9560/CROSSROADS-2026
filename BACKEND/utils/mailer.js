const nodemailer = require('nodemailer');

const resolvePublicFrontendUrl = () => {
  const raw = process.env.FRONTEND_PUBLIC_URL || 'https://crossroads-hiet.netlify.app';
  const candidates = String(raw)
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const nonLocal = candidates.find((u) => !/localhost|127\.0\.0\.1/i.test(u));
  return nonLocal || candidates[0] || 'https://crossroads-hiet.netlify.app';
};

const BRAND_NAME = 'CROSSROADS 2k27';
const THEME_TAGLINE = 'HIET GHAZIABAD ANNUAL FEST';
const FRONTEND_URL = resolvePublicFrontendUrl();
const EMAIL_BANNER_URL = process.env.EMAIL_BANNER_URL || `${FRONTEND_URL}/email%20banner.png`;
const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/DaK4uonBMwd4k7s8Pv7RNu';

const IDENTITY = {
  club: 'Team Tech Fusion',
  institute: 'Hi-Tech Institute of Engineering & Technology Ghaziabad (HIET)',
  email: 'crossroads2k27@hietgroup.org',
  whatsappDisplay: '+91 8377916454',
  whatsappUrl: 'https://wa.me/918377916454',
  whatsappGroupUrl: WHATSAPP_GROUP_URL,
  instagramHandle: '@hitech_college_',
  instagramUrl: 'https://www.instagram.com/hitech_college_',
  linkedinLabel: 'linkedin.com/company/hi-tech-institute-of-engineering-and-technology',
  linkedinUrl: 'https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/',
  websiteUrl: FRONTEND_URL,
  festDates: '26-27 Feb 2027',
  registrationWindow: 'Starts: 15 Dec 2026 | Last Date: 10 Feb 2027'
};

// Discover all configured SMTP credentials from environment variables ONLY (never hardcode secrets)
const buildSmtpConfigs = () => {
  const configs = [];
  const seenUsers = new Set();

  const addConfig = (name, user, pass) => {
    const cleanUser = user?.trim();
    const cleanPass = pass?.trim();
    if (!cleanUser || !cleanPass) return;
    const key = cleanUser.toLowerCase();
    if (seenUsers.has(key)) return;
    seenUsers.add(key);
    configs.push({ name, user: cleanUser, pass: cleanPass });
  };

  for (let i = 1; i <= 20; i++) {
    const envUser = process.env[`SMTP_${i}_USER`];
    const envPass = process.env[`SMTP_${i}_PASS`];
    if (envUser && envPass) {
      const label = envUser.split('@')[0];
      addConfig(`SMTP ${i} (${label})`, envUser, envPass);
    }
  }

  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    addConfig('SMTP Primary (EMAIL_USER)', process.env.EMAIL_USER, process.env.EMAIL_PASS);
  }

  return configs;
};

const smtpConfigs = buildSmtpConfigs();

const transporters = smtpConfigs.map((cfg) => ({
  name: cfg.name,
  user: cfg.user,
  transporter: nodemailer.createTransport({
    service: 'gmail',
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
    rateDelta: 1000,
    rateLimit: 4,
    auth: {
      user: cfg.user,
      pass: cfg.pass
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 25000
  })
}));

let currentSmtpIndex = 0;

// Fast lock-free Round Robin index distributes evenly across all SMTP pool accounts without DB write contention
const getRoundRobinStartIndex = async () => {
  if (transporters.length === 0) {
    throw new Error('No SMTP transporters configured');
  }
  const idx = currentSmtpIndex % transporters.length;
  currentSmtpIndex = (currentSmtpIndex + 1) % transporters.length;
  return idx;
};

const sendMailRoundRobin = async (mailOptions, optionsMeta = {}) => {
  if (transporters.length === 0) {
    throw new Error('No SMTP transporters configured');
  }

  const { preferredSmtpUser = null, fromLabel = BRAND_NAME } = optionsMeta;
  const safeFromLabel = String(fromLabel || BRAND_NAME).replace(/[\r\n"]/g, ' ').trim();
  const safeSubject = mailOptions.subject ? String(mailOptions.subject).replace(/[\r\n]+/g, ' ').trim() : '';
  const safeReplyTo = String(mailOptions.replyTo || IDENTITY.email).replace(/[\r\n]+/g, '').trim();

  let orderedQueue = [];
  if (preferredSmtpUser) {
    const preferred = transporters.find(
      (t) => t.user.toLowerCase() === preferredSmtpUser.trim().toLowerCase()
    );
    if (preferred) {
      orderedQueue = [preferred, ...transporters.filter((t) => t.user !== preferred.user)];
    }
  }

  if (orderedQueue.length === 0) {
    const startIdx = await getRoundRobinStartIndex();
    for (let i = 0; i < transporters.length; i++) {
      orderedQueue.push(transporters[(startIdx + i) % transporters.length]);
    }
  }

  let lastError = null;
  for (let i = 0; i < orderedQueue.length; i++) {
    const smtp = orderedQueue[i];
    try {
      const options = {
        ...mailOptions,
        subject: safeSubject,
        from: `"${safeFromLabel}" <${smtp.user}>`,
        replyTo: safeReplyTo
      };

      const info = await smtp.transporter.sendMail(options);
      console.log(
        `[Round Robin ${smtp.name}] Sent to: ${mailOptions.to || mailOptions.bcc} (attempt ${i + 1}/${orderedQueue.length})`
      );
      return {
        success: true,
        info,
        sentVia: smtp.user,
        smtpName: smtp.name,
        attempt: i + 1
      };
    } catch (err) {
      lastError = err;
      // Only fail over when failure happened BEFORE SMTP accepted DATA; otherwise risk sending duplicate copy!
      const alreadySentData =
        err.command === 'DATA' ||
        (err.code === 'ETIMEDOUT' && err.command !== 'CONN' && err.command !== 'AUTH');
      if (alreadySentData) {
        throw new Error(`SMTP acknowledgement uncertain after DATA (${err.message})`);
      }
      console.warn(`[Round Robin ${smtp.name}] Pre-send error: ${err.message}. Failing over...`);
    }
  }

  throw lastError || new Error('All SMTP servers in Round Robin pool failed');
};

const EVENT_DISPLAY_NAMES = {
  'code-puzzle': 'Coding Competition',
  'project-exhibition': 'Project Exhibition',
  'robo-race': 'Robot Competition',
  'technical-poster': 'Poster Making',
  'online-game': 'Online Game Competition',
  'dance-competition': 'Dance Competition (Solo)',
  'cultural-events': 'Cultural Event (Group Dance)',
  'rock-band': 'Live Rock Musical Band',
  'rangoli-competition': 'Rangoli Competition',
  'food-without-fire': 'Food Without Fire',
  'short-film-maker': 'Reel Making Contest',
  'youth-parliament': 'Youth Parliament',
  'ad-mad-show': 'Ad-Mad Show',
  'nukkad-natak': 'Nukkad-Natak',
  'fashion-show': 'Fashion Show',
  'treasure-hunt': 'Treasure Hunt'
};

const EVENT_SIZE_LIMITS = {
  'code-puzzle': [1, 1],
  'project-exhibition': [1, 4],
  'robo-race': [1, 4],
  'technical-poster': [1, 4],
  'online-game': [1, 4],
  'dance-competition': [1, 1],
  'cultural-events': [1, 4],
  'rock-band': [1, 6],
  'rangoli-competition': [1, 3],
  'food-without-fire': [1, 4],
  'short-film-maker': [1, 2],
  'youth-parliament': [1, 1],
  'ad-mad-show': [1, 5],
  'nukkad-natak': [5, 8],
  'fashion-show': [1, 8],
  'treasure-hunt': [5, 8]
};

const getEventDisplay = (eventKey) => {
  if (!eventKey) return `${BRAND_NAME} Event`;
  return EVENT_DISPLAY_NAMES[eventKey] || eventKey.toUpperCase().replace(/-/g, ' ');
};

const escapeHtml = (str) => {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/**
 * Full-bleed edge-to-edge Sunstone-aligned email document (0 outer margin & 0 outer padding)
 * displaying top global `email banner.png`, salutation/tagline zone, modular body, activated WhatsApp
 * community block, social links, and support contact (`crossroads2k27@hietgroup.org`).
 */
const buildResponsiveEmailDocument = ({
  badgeText = 'ANNUAL FEST 2k27',
  title = BRAND_NAME,
  accentColor = '#c88c32',
  bodyHtml = ''
}) => {
  return `<!DOCTYPE html>
<html lang="en" style="margin:0; padding:0;">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${escapeHtml(title)}</title>
  <style>
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      min-width: 100% !important;
      background-color: #f5f6fa !important;
      font-family: 'Public Sans', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    table, td {
      border-collapse: collapse;
    }
    img {
      border: 0;
      outline: none;
      text-decoration: none;
      display: block;
    }
    @media only screen and (max-width: 600px) {
      .email-container {
        width: 100% !important;
        max-width: 100% !important;
      }
      .inner-pad {
        padding: 16px 14px !important;
      }
      .kpi-col {
        display: block !important;
        width: 100% !important;
        padding: 0 0 8px 0 !important;
      }
      .social-pill {
        display: block !important;
        margin: 6px 0 !important;
      }
    }
  </style>
</head>
<body style="margin:0; padding:0; width:100%; background-color:#f5f6fa; color:#222222;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%; margin:0; padding:0; background-color:#f5f6fa;">
    <tr>
      <td align="center" style="margin:0; padding:0;">
        <table role="presentation" class="email-container" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%; max-width:680px; margin:0; padding:0; background-color:#ffffff; color:#222222; border:1px solid #e2e5ef;">
          <!-- 1. Global Edge-to-Edge Banner -->
          <tr>
            <td style="margin:0; padding:0; background-color:#223668;">
              <img
                src="${EMAIL_BANNER_URL}"
                alt="${BRAND_NAME} — ${THEME_TAGLINE}"
                width="680"
                style="display:block; width:100%; max-width:100%; height:auto; margin:0; padding:0; border:0;"
              />
            </td>
          </tr>

          <!-- Deep Navy Seal Strip -->
          <tr>
            <td style="margin:0; padding:10px 14px; background-color:#151f38; border-top:3px solid ${accentColor}; text-align:center;">
              <span style="font-size:10px; font-weight:800; letter-spacing:1.8px; text-transform:uppercase; color:#dec8a0;">
                ${escapeHtml(badgeText)} &bull; ${IDENTITY.festDates} &bull; HIET GHAZIABAD
              </span>
            </td>
          </tr>

          <!-- Main Content Area -->
          <tr>
            <td class="inner-pad" style="margin:0; padding:22px 20px; background-color:#ffffff; color:#222222;">
              ${bodyHtml}

              <!-- Activated Official WhatsApp Group CTA -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%; margin:18px 0 0; background-color:#f5f6fa; border:1px solid #d9dee9; border-radius:8px;">
                <tr>
                  <td style="padding:16px 14px; text-align:center;">
                    <div style="font-size:13px; font-weight:800; letter-spacing:0.8px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
                      Official CROSSROADS 2k27 WhatsApp Community
                    </div>
                    <p style="margin:0 0 12px; font-size:12.5px; line-height:1.5; color:#444444;">
                      Join immediately for event briefings, reporting counters, and live fest updates.
                    </p>
                    <a
                      href="${WHATSAPP_GROUP_URL}"
                      target="_blank"
                      style="display:inline-block; padding:10px 24px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:4px; font-weight:800; font-size:13px; letter-spacing:0.4px;"
                    >
                      Join WhatsApp Group &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Social Links & Support Footer -->
          <tr>
            <td class="inner-pad" style="margin:0; padding:20px 16px; background-color:#151f38; color:#ffffff; text-align:center; border-top:3px solid ${accentColor};">
              <div style="font-size:14px; font-weight:800; color:#dec8a0; letter-spacing:0.6px;">
                ${BRAND_NAME} &bull; HIET Ghaziabad Annual Fest
              </div>
              <div style="font-size:11.5px; color:#cbd2e1; margin-top:4px;">
                ${IDENTITY.institute}
              </div>
              <div style="font-size:11px; color:#dec8a0; font-weight:700; margin-top:5px;">
                Reg: ${IDENTITY.registrationWindow} &nbsp;&bull;&nbsp; Event: ${IDENTITY.festDates}
              </div>

              <div style="margin:14px 0 12px;">
                <a class="social-pill" href="${IDENTITY.websiteUrl}/" style="display:inline-block; margin:4px 4px; padding:6px 12px; background:#223668; border:1px solid rgba(222,200,160,0.45); border-radius:4px; color:#dec8a0; text-decoration:none; font-size:11.5px; font-weight:700;">
                  Website Portal
                </a>
                <a class="social-pill" href="${IDENTITY.instagramUrl}" style="display:inline-block; margin:4px 4px; padding:6px 12px; background:#223668; border:1px solid rgba(255,255,255,0.22); border-radius:4px; color:#ffffff; text-decoration:none; font-size:11.5px; font-weight:700;">
                  Instagram: ${IDENTITY.instagramHandle}
                </a>
                <a class="social-pill" href="${IDENTITY.linkedinUrl}" style="display:inline-block; margin:4px 4px; padding:6px 12px; background:#223668; border:1px solid rgba(255,255,255,0.22); border-radius:4px; color:#ffffff; text-decoration:none; font-size:11.5px; font-weight:700;">
                  LinkedIn
                </a>
                <a class="social-pill" href="${WHATSAPP_GROUP_URL}" style="display:inline-block; margin:4px 4px; padding:6px 12px; background:#c88c32; border-radius:4px; color:#ffffff; text-decoration:none; font-size:11.5px; font-weight:700;">
                  WhatsApp Group
                </a>
              </div>

              <div style="font-size:12px; color:#d4dae8; line-height:1.7;">
                Support Email: <a href="mailto:${IDENTITY.email}" style="color:#dec8a0; font-weight:700; text-decoration:none;">${IDENTITY.email}</a>
                &nbsp;|&nbsp;
                Helpline: <a href="${IDENTITY.whatsappUrl}" style="color:#70cbff; text-decoration:none;">${IDENTITY.whatsappDisplay}</a>
              </div>
              <div style="font-size:10.5px; color:#929cb5; margin-top:6px;">
                ${BRAND_NAME} &bull; ${THEME_TAGLINE}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

/**
 * Extract unique valid additional teammate emails excluding team leader email.
 */
const getUniqueMemberEmails = (team) => {
  const leaderEmail = (team.leader?.email || '').trim().toLowerCase();
  const seen = new Set(leaderEmail ? [leaderEmail] : []);
  const uniqueMembers = [];

  for (const m of team.members || []) {
    const email = m?.email?.trim();
    if (email && email.includes('@') && !seen.has(email.toLowerCase())) {
      seen.add(email.toLowerCase());
      uniqueMembers.push(email);
    }
  }
  return uniqueMembers;
};

/**
 * Shared tabular team & member summary block used identically across registration confirmations
 * and all admin-dispatched conditional / broadcast emails.
 */
const buildUnifiedTeamTablesHtml = (team) => {
  const eventName = escapeHtml(getEventDisplay(team.event));

  const memberRowsHtml =
    team.members && team.members.length > 0
      ? team.members
          .map(
            (m) => `
          <tr>
            <td style="padding:9px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12.5px; font-weight:600;">${escapeHtml(m.name)}</td>
            <td style="padding:9px 10px; border:1px solid #d9dee9; color:#444444; font-size:12px; word-break:break-all;">${escapeHtml(m.email)}</td>
          </tr>
        `
          )
          .join('')
      : `
          <tr>
            <td colspan="2" style="padding:10px; border:1px solid #d9dee9; text-align:center; color:#6e6e6e; font-size:12px;">
              Solo Participant (Leader Only — No Additional Members)
            </td>
          </tr>
        `;

  return `
    <!-- Team Details Table -->
    <div style="margin:0 0 16px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Registration Summary
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background-color:#ffffff;">
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; width:42%; background-color:#f5f6fa;">Team ID</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#223668; font-size:13px; font-weight:800; font-family:monospace;">${escapeHtml(team.teamId)}</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Team Name</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12.5px; font-weight:700;">${escapeHtml(team.teamName)}</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Leader Name</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12.5px;">${escapeHtml(team.leader?.name)}</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Leader Email</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#223668; font-size:12px; word-break:break-all;">${escapeHtml(team.leader?.email)}</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Team Size (Including Leader)</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12.5px; font-weight:700;">${escapeHtml(team.teamSize)} Member(s)</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Event Name</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#c88c32; font-size:12.5px; font-weight:800;">${eventName}</td>
        </tr>
      </table>
    </div>

    <!-- Additional Members Roster Table -->
    <div style="margin:0;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Team Members Roster (Kept in CC)
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background-color:#ffffff;">
        <thead>
          <tr style="background-color:#223668;">
            <th style="padding:9px 10px; border:1px solid #223668; text-align:left; color:#ffffff; font-size:11.5px; text-transform:uppercase;">Member Name</th>
            <th style="padding:9px 10px; border:1px solid #223668; text-align:left; color:#ffffff; font-size:11.5px; text-transform:uppercase;">Email</th>
          </tr>
        </thead>
        <tbody>
          ${memberRowsHtml}
        </tbody>
      </table>
    </div>
    ${
      team?.event === 'project-exhibition' && team?.projectDetails?.title
        ? `
    <!-- Project Exhibition Submission Details -->
    <div style="margin:16px 0 0;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Project Exhibition Details
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background-color:#ffffff;">
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; width:38%; background-color:#f5f6fa;">Project Title</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#223668; font-size:12.5px; font-weight:800;">${escapeHtml(team.projectDetails.title)}</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Domain</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#c88c32; font-size:12px; font-weight:800;">${escapeHtml(team.projectDetails.domain)}</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Description</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#222222; font-size:12px; line-height:1.5;">${escapeHtml(team.projectDetails.description)}</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">GitHub Repository</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12px; word-break:break-all;"><a href="${escapeHtml(team.projectDetails.githubUrl)}" style="color:#1d4ed8; font-weight:700; text-decoration:none;">${escapeHtml(team.projectDetails.githubUrl)}</a></td>
        </tr>
        ${
          team.projectDetails.liveUrl
            ? `<tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Live URL</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12px; word-break:break-all;"><a href="${escapeHtml(team.projectDetails.liveUrl)}" style="color:#1d4ed8; font-weight:700; text-decoration:none;">${escapeHtml(team.projectDetails.liveUrl)}</a></td>
        </tr>`
            : ''
        }
        ${
          team.projectDetails.pptOrDemoUrl
            ? `<tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">PPT / Demo Video</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12px; word-break:break-all;"><a href="${escapeHtml(team.projectDetails.pptOrDemoUrl)}" style="color:#1d4ed8; font-weight:700; text-decoration:none;">${escapeHtml(team.projectDetails.pptOrDemoUrl)}</a></td>
        </tr>`
            : ''
        }
      </table>
    </div>`
        : ''
    }
    </div>
  `;
};

const formatIstDisplay = (dateInput) => {
  if (!dateInput) return 'TBA';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return (
    d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }) + ' IST'
  );
};

const generateRegistrationConfirmationHtml = (team, options = {}) => {
  const eventName = escapeHtml(getEventDisplay(team.event));
  const studentLoginUrl = `${FRONTEND_URL}/student/login`;
  const showTempCredentials = Boolean(options?.isNewStudentAccount && options?.tempPassword);
  const tempPasswordEscaped = escapeHtml(options?.tempPassword || '');

  const credentialsBlockHtml = showTempCredentials
    ? `
    <!-- Student Dashboard Credentials Box (New Account Only) -->
    <div style="margin:16px 0; padding:16px; background-color:#eff6ff; border:1.5px solid #223668; border-radius:8px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:8px;">
        Student Dashboard Portal Access (Team Leader Only)
      </div>
      <p style="margin:0 0 10px; font-size:12.5px; line-height:1.55; color:#1e293b;">
        Manage team details, view announcements, and complete mandatory RSVP attendance confirmation using your new Student Dashboard account:
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background:#ffffff; margin-bottom:12px;">
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; width:38%; background:#f8fafc;">Registered Login Email</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#223668; font-size:12.5px; font-weight:700; font-family:monospace; word-break:break-all;">${escapeHtml(team.leader?.email)}</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Temporary Password</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#b45309; font-size:13px; font-weight:800; font-family:monospace;">${tempPasswordEscaped}</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Portal URL</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; font-size:12px; word-break:break-all;">
            <a href="${escapeHtml(studentLoginUrl)}" style="color:#1d4ed8; font-weight:700; text-decoration:none;">${escapeHtml(studentLoginUrl)}</a>
          </td>
        </tr>
      </table>
      <div style="padding:10px 12px; background-color:#fef3c7; border:1px solid #f59e0b; border-radius:6px; font-size:12px; line-height:1.5; color:#78350f; margin-bottom:12px;">
        <strong>Mandatory First-Login Security Notice:</strong> Your temporary password must be changed upon your first successful login. Email ownership verification (OTP) is required to protect your account before setting a personal password.
      </div>
      <div style="text-align:center;">
        <a href="${escapeHtml(studentLoginUrl)}" target="_blank" style="display:inline-block; padding:11px 24px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:5px; font-weight:800; font-size:12.5px; text-transform:uppercase; letter-spacing:0.6px;">
          Login to Student Dashboard &rarr;
        </a>
      </div>
    </div>
  `
    : `
    <!-- Existing Student Dashboard Access Link -->
    <div style="margin:16px 0; padding:14px 16px; background-color:#f5f6fa; border:1px solid #223668; border-radius:8px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Student Dashboard Portal Access
      </div>
      <p style="margin:0 0 10px; font-size:12.5px; line-height:1.55; color:#334155;">
        Sign in to the Student Dashboard with your registered email (<strong>${escapeHtml(team.leader?.email)}</strong>) and existing password (or use Team ID + Email OTP) to view your registrations, updates, and RSVP portal.
      </p>
      <div style="text-align:center;">
        <a href="${escapeHtml(studentLoginUrl)}" target="_blank" style="display:inline-block; padding:10px 22px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:5px; font-weight:800; font-size:12px; text-transform:uppercase; letter-spacing:0.6px;">
          Open Student Dashboard &rarr;
        </a>
      </div>
    </div>
  `;

  const bodyHtml = `
    <!-- 2. Salutation -->
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${escapeHtml(team.leader?.name)}</strong> &amp; Team <strong style="color:#c88c32;">${escapeHtml(team.teamName)}</strong>,
    </p>

    <!-- 3. Event Tagline -->
    <div style="margin:0 0 14px; padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #c88c32;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.4px; color:#223668; text-transform:uppercase;">
        ${BRAND_NAME} &bull; HIET GHAZIABAD ANNUAL FEST
      </div>
      <div style="font-size:12.5px; font-weight:600; color:#444444; margin-top:2px;">
        ${THEME_TAGLINE}
      </div>
    </div>

    <!-- 4. Congratulations + Team Name + 2-Line Description -->
    <div style="margin:0 0 16px; padding:14px; background-color:#f2e8d9; border:1px solid #dec8a0; border-radius:6px;">
      <h2 style="margin:0 0 6px; font-size:16px; color:#223668; font-weight:800;">
        Congratulations, Team ${escapeHtml(team.teamName)}!
      </h2>
      <p style="margin:0; font-size:13px; line-height:1.6; color:#222222;">
        Your squad is officially registered for <strong>${eventName}</strong> at ${BRAND_NAME}, HIET Ghaziabad (${IDENTITY.festDates}).<br/>
        Save your Team Registration ID below and ensure your full squad reports together with valid college ID cards.
      </p>
    </div>

    ${buildUnifiedTeamTablesHtml(team)}
    ${credentialsBlockHtml}
  `;

  return buildResponsiveEmailDocument({
    badgeText: 'REGISTRATION CONFIRMED',
    title: `${BRAND_NAME} — ${team.teamName}`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

const generateStudentOtpEmailHtml = ({
  leaderName = 'Participant',
  teamId = '',
  email = '',
  otp = '',
  purposeLabel = 'Student Dashboard Verification',
  expiresMinutes = 10,
  badgeText = 'SECURITY VERIFICATION OTP',
  headline = 'Verify Your Email Address!',
  introHtml = '',
  stageLabel = ''
}) => {
  const safeName = escapeHtml(leaderName || 'Participant');
  const safeEmail = escapeHtml(email || '');
  const safeOtp = escapeHtml(otp || '');
  const safeTeamId = escapeHtml(teamId || '');
  const resolvedStage = stageLabel || purposeLabel || 'Email OTP Verification';
  const defaultIntro = `A verification request was initiated for <strong>${escapeHtml(purposeLabel)}</strong> on the ${BRAND_NAME} Student Dashboard${teamId ? ` for Team ID <strong>${safeTeamId}</strong>` : ''}.<br/>Enter the verification code below to confirm your email ownership.`;

  const bodyHtml = `
    <!-- 2. Salutation -->
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${safeName}</strong>,
    </p>

    <!-- 3. Event Tagline -->
    <div style="margin:0 0 14px; padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #c88c32;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.4px; color:#223668; text-transform:uppercase;">
        ${BRAND_NAME} &bull; HIET GHAZIABAD ANNUAL FEST
      </div>
      <div style="font-size:12.5px; font-weight:600; color:#444444; margin-top:2px;">
        ${THEME_TAGLINE}
      </div>
    </div>

    <!-- 4. Highlight Banner -->
    <div style="margin:0 0 16px; padding:14px; background-color:#f2e8d9; border:1px solid #dec8a0; border-radius:6px;">
      <h2 style="margin:0 0 6px; font-size:16px; color:#223668; font-weight:800;">
        ${escapeHtml(headline)}
      </h2>
      <p style="margin:0; font-size:13px; line-height:1.6; color:#222222;">
        ${introHtml || defaultIntro}
      </p>
    </div>

    <!-- Verification Summary Table -->
    <div style="margin:0 0 16px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Verification Summary
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background-color:#ffffff;">
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; width:42%; background-color:#f5f6fa;">Applicant Name</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12.5px; font-weight:700;">${safeName}</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Email Address</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#223668; font-size:12px; word-break:break-all;">${safeEmail}</td>
        </tr>
        ${
          teamId
            ? `<tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Team ID</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#223668; font-size:13px; font-weight:800; font-family:monospace;">${safeTeamId}</td>
        </tr>`
            : ''
        }
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Verification Stage</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#c88c32; font-size:12.5px; font-weight:800;">${escapeHtml(resolvedStage)}</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Code Validity</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12.5px; font-weight:700;">${expiresMinutes} Minutes (Single Use)</td>
        </tr>
      </table>
    </div>

    <!-- Alphanumeric OTP Box -->
    <div style="margin:16px 0; padding:16px; background-color:#eff6ff; border:1.5px solid #223668; border-radius:8px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:8px;">
        One-Time Verification Code
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background:#ffffff; margin-bottom:12px;">
        <tr>
          <td style="padding:14px 12px; border:1px solid #cbd5e1; text-align:center;">
            <div style="font-size:10.5px; font-weight:800; letter-spacing:1.4px; text-transform:uppercase; color:#64748b; margin-bottom:6px;">
              Enter This Code To Verify
            </div>
            <div style="font-size:30px; font-weight:900; letter-spacing:8px; color:#223668; font-family:monospace;">
              ${safeOtp}
            </div>
          </td>
        </tr>
      </table>
      <div style="padding:10px 12px; background-color:#fef3c7; border:1px solid #f59e0b; border-radius:6px; font-size:12px; line-height:1.5; color:#78350f;">
        <strong>Security Notice:</strong> This verification code expires in ${expiresMinutes} minutes and can only be used once. Never share this OTP with anyone. If you did not initiate this request, you may safely ignore this email.
      </div>
    </div>
  `;

  return buildResponsiveEmailDocument({
    badgeText,
    title: `${BRAND_NAME} — Verification Code`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

const generateRegistrationLeaderOtpEmailHtml = ({
  leaderName = 'Team Leader',
  email = '',
  otp = '',
  expiresMinutes = 10
}) =>
  generateStudentOtpEmailHtml({
    leaderName,
    email,
    otp,
    expiresMinutes,
    badgeText: 'REGISTRATION EMAIL VERIFICATION',
    headline: 'Verify Your Team Leader Email!',
    stageLabel: 'Step 1 — Registration Email OTP',
    introHtml: `Welcome to <strong>${BRAND_NAME}</strong> at HIET Ghaziabad (${IDENTITY.festDates}).<br/>Enter the 6-character alphanumeric OTP below in <strong>Step 1</strong> of the registration form to confirm your email and unlock Step 2.`
  });

const generateStudentPasswordResetEmailHtml = ({ email = '', resetUrl = '', otp = '', expiresMinutes = 15 }) => {
  const bodyHtml = `
    <p style="margin:0 0 12px; font-size:15px; line-height:1.5; color:#222222;">
      Dear Team Leader,
    </p>
    <p style="margin:0 0 14px; font-size:13.5px; line-height:1.6; color:#334155;">
      We received a request to reset the Student Dashboard password associated with <strong>${escapeHtml(email)}</strong>.
    </p>
    <div style="margin:16px 0; padding:16px; background-color:#f5f6fa; border:1.5px solid #223668; border-radius:8px; text-align:center;">
      <a href="${escapeHtml(resetUrl)}" target="_blank" style="display:inline-block; padding:12px 26px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:800; font-size:13px; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:14px;">
        Reset Student Password &rarr;
      </a>
      <div style="font-size:11.5px; color:#475569; margin-bottom:6px;">
        Or enter this 6-digit verification code on the Reset Password page:
      </div>
      <div style="font-size:24px; font-weight:900; letter-spacing:6px; color:#c88c32; font-family:monospace;">
        ${escapeHtml(otp)}
      </div>
      <div style="font-size:11.5px; color:#b45309; font-weight:700; margin-top:8px;">
        Link and code expire in ${expiresMinutes} minutes (single use).
      </div>
    </div>
    <p style="margin:0; font-size:12px; line-height:1.6; color:#64748b;">
      For security, existing passwords are never transmitted via email. If you did not request a reset, ignore this message.
    </p>
  `;

  return buildResponsiveEmailDocument({
    badgeText: 'PASSWORD RECOVERY',
    title: `${BRAND_NAME} — Password Reset`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

const generateStudentPasswordChangedEmailHtml = ({ email = '', changedAtIst = '' }) => {
  const loginUrl = `${FRONTEND_URL}/student/login`;
  const bodyHtml = `
    <p style="margin:0 0 12px; font-size:15px; line-height:1.5; color:#222222;">
      Dear Team Leader,
    </p>
    <div style="margin:0 0 16px; padding:14px; background-color:#ecfdf5; border:1px solid #10b981; border-radius:6px;">
      <h2 style="margin:0 0 6px; font-size:15.5px; color:#065f46; font-weight:800;">
        Student Dashboard Password Updated Successfully
      </h2>
      <p style="margin:0; font-size:13px; line-height:1.6; color:#064e3b;">
        The password for your Team Leader account (<strong>${escapeHtml(email)}</strong>) was updated on <strong>${escapeHtml(changedAtIst || formatIstDisplay(new Date()))}</strong>. Previous sessions have been invalidated.
      </p>
    </div>
    <p style="margin:0 0 14px; font-size:12.5px; line-height:1.6; color:#475569;">
      For your security, your new password is never included in emails. If you did not authorize this change, please contact technical support immediately at <strong>${IDENTITY.email}</strong>.
    </p>
    <div style="text-align:center;">
      <a href="${escapeHtml(loginUrl)}" target="_blank" style="display:inline-block; padding:10px 22px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:5px; font-weight:800; font-size:12px; text-transform:uppercase;">
        Open Student Dashboard &rarr;
      </a>
    </div>
  `;

  return buildResponsiveEmailDocument({
    badgeText: 'SECURITY CONFIRMATION',
    title: `${BRAND_NAME} — Password Updated`,
    accentColor: '#10b981',
    bodyHtml
  });
};

const generateRsvpCampaignEmailHtml = ({
  team,
  rsvpRecord,
  roundNumber = 1,
  deadlineIst = '02 Feb 2027, 11:59 PM IST',
  participantActionLinks = {},
  dashboardUrl = `${FRONTEND_URL}/student/dashboard?tab=rsvp`
}) => {
  const eventName = escapeHtml(getEventDisplay(team.event));
  const alreadyCompleted = Boolean(rsvpRecord?.initialSubmittedAt);
  const participants = Array.isArray(rsvpRecord?.participantResponses) ? rsvpRecord.participantResponses : [];
  const roundLabel =
    roundNumber === 1
      ? 'ROUND 1 — INITIAL ATTENDANCE CONFIRMATION'
      : roundNumber === 2
        ? alreadyCompleted
          ? 'ROUND 2 — VERIFICATION & ACKNOWLEDGMENT'
          : 'ROUND 2 — ATTENDANCE CONFIRMATION REMINDER'
        : alreadyCompleted
          ? 'ROUND 3 — FINAL VERIFICATION & ACKNOWLEDGMENT'
          : 'ROUND 3 — FINAL ATTENDANCE CONFIRMATION DEADLINE';

  const participantRowsHtml = participants
    .map((p) => {
      const snap = p.currentMemberSnapshot || {};
      const roleLabel =
        p.participantRole === 'solo'
          ? 'Solo Participant'
          : p.participantRole === 'leader'
            ? 'Team Leader'
            : 'Team Member';
      const isLeaderOrSolo = p.participantRole === 'leader' || p.participantRole === 'solo';
      const links = participantActionLinks[p.participantId] || {};

      let optionsHtml = '';
      if (alreadyCompleted) {
        const badgeBg =
          p.attendanceStatus === 'will_attend'
            ? '#dcfce7; color:#166534; border:1px solid #86efac'
            : '#fee2e2; color:#991b1b; border:1px solid #fca5a5';
        const statusText = p.attendanceStatus === 'will_attend' ? 'Confirmed Attending' : 'Not Attending';
        optionsHtml = `<span style="display:inline-block; padding:4px 10px; border-radius:4px; font-size:11px; font-weight:800; background:${badgeBg};">${statusText}${p.replacementStatus === 'replaced' ? ' (Replaced)' : ''}</span>`;
      } else {
        const attendUrl = escapeHtml(links.willAttendUrl || dashboardUrl);
        const notAttendUrl = escapeHtml(links.willNotAttendUrl || dashboardUrl);
        const replaceUrl = escapeHtml(links.replaceUrl || dashboardUrl);
        optionsHtml = `
          <div style="margin-top:6px;">
            <a href="${attendUrl}" target="_blank" style="display:inline-block; margin:2px 4px 2px 0; padding:6px 10px; background:#047857; color:#ffffff; text-decoration:none; border-radius:4px; font-size:11px; font-weight:700;">1. I Will Attend</a>
            <a href="${notAttendUrl}" target="_blank" style="display:inline-block; margin:2px 4px 2px 0; padding:6px 10px; background:#b91c1c; color:#ffffff; text-decoration:none; border-radius:4px; font-size:11px; font-weight:700;">2. I Will Not Attend</a>
            ${
              !isLeaderOrSolo
                ? `<a href="${replaceUrl}" target="_blank" style="display:inline-block; margin:2px 0; padding:6px 10px; background:#1d4ed8; color:#ffffff; text-decoration:none; border-radius:4px; font-size:11px; font-weight:700;">3. Replace Member</a>`
                : ''
            }
          </div>
        `;
      }

      return `
        <tr>
          <td style="padding:10px; border:1px solid #d9dee9; vertical-align:top;">
            <div style="font-size:13px; font-weight:800; color:#223668;">${escapeHtml(snap.name || 'Participant')}</div>
            <div style="font-size:11.5px; color:#475569; word-break:break-all;">${escapeHtml(snap.email || '')}</div>
            <div style="font-size:11px; font-weight:700; color:#c88c32; text-transform:uppercase; margin-top:2px;">${roleLabel}</div>
          </td>
          <td style="padding:10px; border:1px solid #d9dee9; vertical-align:middle;">
            ${optionsHtml}
          </td>
        </tr>
      `;
    })
    .join('');

  const mainCtaText = alreadyCompleted ? 'Verify & Acknowledge Final Details' : 'Confirm Attendance Now';
  const bodyHtml = `
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${escapeHtml(team.leader?.name)}</strong>,
    </p>
    <div style="margin:0 0 14px; padding:12px 14px; background-color:${alreadyCompleted ? '#eff6ff' : '#fef3c7'}; border-left:4px solid ${alreadyCompleted ? '#223668' : '#c88c32'}; border-radius:4px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.2px; color:#223668; text-transform:uppercase;">
        ${roundLabel}
      </div>
      <p style="margin:6px 0 0; font-size:13px; line-height:1.55; color:#1e293b;">
        ${
          alreadyCompleted
            ? 'Your initial RSVP response is already recorded and locked. Please review your confirmed participant details below and click Verify & Acknowledge to complete this verification round.'
            : 'Mandatory pre-event attendance confirmation is now open. Every participant (including Team Leader) must have their final attendance status confirmed in the authenticated Student Dashboard before final attendance sheets are locked.'
        }
      </p>
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; margin-bottom:16px;">
      <tr>
        <td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700; color:#475569; width:38%;">Team ID</td>
        <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:13px; font-weight:800; color:#223668; font-family:monospace;">${escapeHtml(team.teamId)}</td>
      </tr>
      ${
        participants.length > 1
          ? `<tr><td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700; color:#475569;">Team Name</td><td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12.5px; font-weight:700; color:#0f172a;">${escapeHtml(team.teamName)}</td></tr>`
          : ''
      }
      <tr>
        <td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700; color:#475569;">Event Name</td>
        <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12.5px; font-weight:800; color:#c88c32;">${eventName}</td>
      </tr>
      <tr>
        <td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700; color:#475569;">Event Dates</td>
        <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12.5px; color:#0f172a;">${IDENTITY.festDates}</td>
      </tr>
      <tr>
        <td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700; color:#475569;">RSVP Deadline</td>
        <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12.5px; font-weight:800; color:#b91c1c;">${escapeHtml(deadlineIst)}</td>
      </tr>
    </table>

    <div style="font-size:11px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
      Participant-Wise Attendance Selection (Authenticated Confirmation Required)
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; margin-bottom:16px;">
      <thead>
        <tr style="background:#223668; color:#ffffff;">
          <th style="padding:9px 10px; border:1px solid #223668; text-align:left; font-size:11.5px; text-transform:uppercase;">Participant & Role</th>
          <th style="padding:9px 10px; border:1px solid #223668; text-align:left; font-size:11.5px; text-transform:uppercase;">${alreadyCompleted ? 'Confirmed Status' : 'Preselect Action'}</th>
        </tr>
      </thead>
      <tbody>${participantRowsHtml}</tbody>
    </table>

    <div style="text-align:center; margin:18px 0 8px;">
      <a href="${escapeHtml(dashboardUrl)}" target="_blank" style="display:inline-block; padding:12px 26px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:800; font-size:13px; text-transform:uppercase; letter-spacing:0.6px;">
        ${mainCtaText} &rarr;
      </a>
    </div>
    <p style="margin:6px 0 0; font-size:11.5px; text-align:center; color:#64748b;">
      Clicking any option securely opens the Student Dashboard where you review and explicitly submit your confirmation. Attendance is never changed automatically from email links.
    </p>
  `;

  return buildResponsiveEmailDocument({
    badgeText: `RSVP ROUND ${roundNumber} NOTICE`,
    title: `${BRAND_NAME} — RSVP Round ${roundNumber} (${team.teamId})`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

const generateRsvpConfirmationEmailHtml = ({
  team,
  rsvpRecord,
  isAcknowledgmentOnly = false,
  isCorrectionUpdate = false,
  correctionReason = '',
  dashboardUrl = `${FRONTEND_URL}/student/dashboard?tab=rsvp`
}) => {
  const eventName = escapeHtml(getEventDisplay(team.event));
  const responses = Array.isArray(rsvpRecord?.participantResponses) ? rsvpRecord.participantResponses : [];
  const confirmedList = responses.filter((p) => p.attendanceStatus === 'will_attend');
  const notAttendingList = responses.filter((p) => p.attendanceStatus === 'will_not_attend');
  const replacedList = responses.filter((p) => p.replacementStatus === 'replaced');

  const renderRows = (items, emptyMsg) =>
    items.length > 0
      ? items
          .map((p) => {
            const snap = p.currentMemberSnapshot || {};
            const roleLabel =
              p.participantRole === 'solo' ? 'Solo' : p.participantRole === 'leader' ? 'Team Leader' : 'Member';
            const repNote =
              p.replacementStatus === 'replaced' && p.previousMemberSnapshot?.name
                ? ` <span style="color:#1d4ed8; font-weight:700;">(Replaced ${escapeHtml(p.previousMemberSnapshot.name)})</span>`
                : '';
            return `<tr>
              <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12.5px; font-weight:700; color:#0f172a;">${escapeHtml(snap.name)}${repNote}</td>
              <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12px; color:#475569;">${roleLabel}</td>
              <td style="padding:8px 10px; border:1px solid #d9dee9; font-size:12px; color:#475569; word-break:break-all;">${escapeHtml(snap.email)}</td>
            </tr>`;
          })
          .join('')
      : `<tr><td colspan="3" style="padding:9px; border:1px solid #d9dee9; text-align:center; color:#64748b; font-size:12px;">${emptyMsg}</td></tr>`;

  const requiresReviewBanner =
    rsvpRecord?.eligibilityStatus === 'requires_admin_review'
      ? `
      <div style="margin:14px 0; padding:12px 14px; background-color:#fef3c7; border:1px solid #f59e0b; border-radius:6px; font-size:12.5px; color:#78350f; line-height:1.55;">
        <strong>Administrative Eligibility Review Required:</strong> ${(rsvpRecord.adminReviewReasons || []).map((r) => escapeHtml(r)).join(' ') || 'Your team composition requires Administrative Review before inclusion on final official attendance sheets.'}
      </div>
    `
      : '';

  const headline = isCorrectionUpdate
    ? 'Administrative RSVP Correction Applied'
    : isAcknowledgmentOnly
      ? `Round ${rsvpRecord?.currentRound || 2} Verification Acknowledged`
      : 'RSVP Confirmation Successful';

  const bodyHtml = `
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${escapeHtml(team.leader?.name)}</strong>,
    </p>
    <div style="margin:0 0 14px; padding:14px; background-color:#ecfdf5; border:1px solid #10b981; border-radius:6px;">
      <h2 style="margin:0 0 6px; font-size:16px; color:#065f46; font-weight:800;">${headline}</h2>
      <p style="margin:0; font-size:13px; line-height:1.6; color:#064e3b;">
        Your RSVP response has been successfully recorded. Confirmed participants will be included in the event attendance preparation process. Further changes require administrative approval.
      </p>
    </div>
    ${
      isCorrectionUpdate && correctionReason
        ? `<div style="margin:0 0 14px; padding:11px 13px; background:#eff6ff; border:1px solid #3b82f6; border-radius:6px; font-size:12.5px; color:#1e3a8a;"><strong>Correction Reason:</strong> ${escapeHtml(correctionReason)}</div>`
        : ''
    }
    ${requiresReviewBanner}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; margin-bottom:14px;">
      <tr><td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700; width:38%;">Team ID</td><td style="padding:8px 10px; border:1px solid #d9dee9; font-family:monospace; font-weight:800; color:#223668;">${escapeHtml(team.teamId)}</td></tr>
      <tr><td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700;">Team Name</td><td style="padding:8px 10px; border:1px solid #d9dee9; font-weight:700;">${escapeHtml(team.teamName)}</td></tr>
      <tr><td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700;">Event Name</td><td style="padding:8px 10px; border:1px solid #d9dee9; font-weight:800; color:#c88c32;">${eventName}</td></tr>
      <tr><td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700;">Total Confirmed Attending</td><td style="padding:8px 10px; border:1px solid #d9dee9; font-weight:800; color:#047857;">${confirmedList.length} Participant(s)</td></tr>
      <tr><td style="padding:8px 10px; border:1px solid #d9dee9; background:#f5f6fa; font-size:12px; font-weight:700;">Recorded Timestamp</td><td style="padding:8px 10px; border:1px solid #d9dee9;">${escapeHtml(formatIstDisplay(rsvpRecord?.submittedAt || rsvpRecord?.lastResponseAt || new Date()))}</td></tr>
    </table>

    <div style="font-size:11px; font-weight:800; letter-spacing:1.1px; text-transform:uppercase; color:#047857; margin:12px 0 6px;">
      Confirmed Attending Participants (${confirmedList.length})
    </div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; margin-bottom:14px;">
      <thead><tr style="background:#065f46; color:#ffffff;"><th style="padding:8px 10px; text-align:left; font-size:11px;">Name</th><th style="padding:8px 10px; text-align:left; font-size:11px;">Role</th><th style="padding:8px 10px; text-align:left; font-size:11px;">Email</th></tr></thead>
      <tbody>${renderRows(confirmedList, 'No participants confirmed attending')}</tbody>
    </table>

    ${
      notAttendingList.length > 0
        ? `<div style="font-size:11px; font-weight:800; letter-spacing:1.1px; text-transform:uppercase; color:#b91c1c; margin:12px 0 6px;">
            Participants Not Attending (${notAttendingList.length})
          </div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; margin-bottom:14px;">
            <thead><tr style="background:#991b1b; color:#ffffff;"><th style="padding:8px 10px; text-align:left; font-size:11px;">Name</th><th style="padding:8px 10px; text-align:left; font-size:11px;">Role</th><th style="padding:8px 10px; text-align:left; font-size:11px;">Email</th></tr></thead>
            <tbody>${renderRows(notAttendingList, 'None')}</tbody>
          </table>`
        : ''
    }

    ${
      replacedList.length > 0
        ? `<div style="margin:10px 0 14px; padding:10px 12px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:6px; font-size:12px; color:#1e3a8a;">
            <strong>Updated Team Replacements:</strong> ${replacedList
              .map(
                (r) =>
                  `${escapeHtml(r.previousMemberSnapshot?.name || 'Previous Member')} &rarr; <strong>${escapeHtml(
                    r.currentMemberSnapshot?.name
                  )}</strong> (${escapeHtml(r.currentMemberSnapshot?.email)})`
              )
              .join('; ')}
          </div>`
        : ''
    }

    <div style="margin:12px 0; padding:12px; background:#f5f6fa; border-left:3px solid #223668; font-size:12px; color:#334155; line-height:1.55;">
      <strong>Event Reporting Instructions:</strong> Please arrive 45 minutes prior to event start with valid college ID cards for physical check-in. Note: RSVP records confirm intention to attend; physical event-day attendance is verified separately at the registration desk.
    </div>

    <div style="text-align:center; margin-top:14px;">
      <a href="${escapeHtml(dashboardUrl)}" target="_blank" style="display:inline-block; padding:10px 22px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:5px; font-weight:800; font-size:12px; text-transform:uppercase;">
        View RSVP on Student Dashboard &rarr;
      </a>
    </div>
  `;

  return buildResponsiveEmailDocument({
    badgeText: headline.toUpperCase(),
    title: `${BRAND_NAME} — ${headline} (${team.teamId})`,
    accentColor: '#10b981',
    bodyHtml
  });
};

const buildUnifiedAdminDispatchHtml = (team, { headline, message, badgeText = 'OFFICIAL UPDATE', accentColor = '#c88c32', ctaText = '', ctaLink = '' }) => {
  const safeCtaLink = ctaLink && /^https?:\/\//i.test(ctaLink.trim()) ? ctaLink.trim() : '';

  const bodyHtml = `
    <!-- Salutation -->
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${escapeHtml(team.leader?.name)}</strong> &amp; Team <strong style="color:#c88c32;">${escapeHtml(team.teamName)}</strong>,
    </p>

    <!-- Event Tagline -->
    <div style="margin:0 0 14px; padding:10px 12px; background-color:#f5f6fa; border-left:3px solid ${accentColor};">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.4px; color:#223668; text-transform:uppercase;">
        ${BRAND_NAME} &bull; HIET GHAZIABAD ANNUAL FEST
      </div>
      <div style="font-size:12.5px; font-weight:600; color:#444444; margin-top:2px;">
        ${THEME_TAGLINE}
      </div>
    </div>

    <!-- Congratulations / Notice & Description -->
    <div style="margin:0 0 16px; padding:14px; background-color:#f5f6fa; border:1px solid #d9dee9; border-radius:6px;">
      <h2 style="margin:0 0 8px; font-size:16px; color:#223668; font-weight:800;">
        ${escapeHtml(headline || `Official Update for ${team.teamName}`)}
      </h2>
      <div style="font-size:13.5px; line-height:1.7; color:#222222; white-space:pre-wrap;">${escapeHtml(message)}</div>
      ${ctaText && safeCtaLink ? `
        <div style="margin-top:14px;">
          <a href="${escapeHtml(safeCtaLink)}" target="_blank" style="display:inline-block; padding:10px 22px; background-color:#223668; color:#ffffff; font-weight:800; font-size:12.5px; text-transform:uppercase; letter-spacing:0.6px; text-decoration:none; border-radius:4px;">
            ${escapeHtml(ctaText)} &rarr;
          </a>
        </div>
      ` : ''}
    </div>

    ${buildUnifiedTeamTablesHtml(team)}
  `;

  return buildResponsiveEmailDocument({
    badgeText,
    title: headline || BRAND_NAME,
    accentColor,
    bodyHtml
  });
};

const buildTeamConfirmationEmailPayload = (team, isManual = false, options = {}) => {
  if (!team.leader?.email) {
    throw new Error('Team leader email is missing');
  }

  const leaderEmail = team.leader.email.trim();
  const uniqueMemberEmails = getUniqueMemberEmails(team);
  const emailHtml = generateRegistrationConfirmationHtml(team, options);
  const subjectPrefix = isManual ? '[Official Update] ' : '';
  const subject = `${subjectPrefix}${BRAND_NAME} Registration Confirmed – ${team.teamName} (${team.teamId})`;

  return {
    category: 'registration_confirmation',
    to: [leaderEmail],
    cc: uniqueMemberEmails,
    subject,
    html: emailHtml,
    teamId: team.teamId,
    teamRef: team._id,
    event: team.event,
    leaderEmail,
    ccCount: uniqueMemberEmails.length,
    ccList: uniqueMemberEmails
  };
};

const sendTeamConfirmationWithMembersCc = async (team, isManual = false, options = {}) => {
  const payload = buildTeamConfirmationEmailPayload(team, isManual, options);
  const mailOptions = {
    to: payload.to[0],
    ...(payload.cc.length > 0 && { cc: payload.cc }),
    subject: payload.subject,
    html: payload.html
  };

  const result = await sendMailRoundRobin(mailOptions);
  return {
    ...result,
    leaderEmail: payload.leaderEmail,
    ccCount: payload.ccCount,
    ccList: payload.ccList
  };
};

const generateStudentPortalInviteEmailHtml = ({
  team,
  studentAccount = null,
  tempPassword = '',
  loginUrl = `${FRONTEND_URL}/student/login`
}) => {
  const eventName = escapeHtml(getEventDisplay(team.event));
  const cleanLoginUrl = escapeHtml(loginUrl || `${FRONTEND_URL}/student/login`);
  const leaderEmail = escapeHtml(team.leader?.email || '');
  const leaderName = escapeHtml(team.leader?.name || 'Team Leader');
  const isSolo = Number(team.teamSize || 1) <= 1 && (!Array.isArray(team.members) || team.members.length === 0);
  const mustChangePassword = studentAccount ? Boolean(studentAccount.mustChangePassword) : Boolean(tempPassword);
  const showTempPassword = Boolean(mustChangePassword && tempPassword);
  const safeTempPassword = escapeHtml(tempPassword || '');

  const membersList = Array.isArray(team.members) ? team.members : [];
  const memberRowsHtml =
    membersList.length > 0
      ? membersList
          .map(
            (m, idx) => `
          <tr>
            <td style="padding:8px 10px; border:1px solid #d9dee9; color:#475569; font-size:12px; font-weight:700; width:38px; text-align:center;">${idx + 1}</td>
            <td style="padding:8px 10px; border:1px solid #d9dee9; color:#0f172a; font-size:12.5px; font-weight:700;">${escapeHtml(m.name)}</td>
            <td style="padding:8px 10px; border:1px solid #d9dee9; color:#475569; font-size:12px; word-break:break-all;">${escapeHtml(m.email)}</td>
          </tr>`
          )
          .join('')
      : `
          <tr>
            <td colspan="3" style="padding:10px; border:1px solid #d9dee9; text-align:center; color:#64748b; font-size:12px;">
              Solo Participant Entry (Team Leader Only)
            </td>
          </tr>`;

  const bodyHtml = `
    <!-- Salutation -->
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${leaderName}</strong>${!isSolo ? ` &amp; Team <strong style="color:#c88c32;">${escapeHtml(team.teamName)}</strong>` : ''},
    </p>

    <!-- Announcement Hero Card -->
    <div style="margin:0 0 16px; padding:16px; background-color:#f2e8d9; border:1px solid #dec8a0; border-left:4px solid #c88c32; border-radius:6px;">
      <div style="font-size:10.5px; font-weight:800; letter-spacing:1.5px; text-transform:uppercase; color:#c88c32; margin-bottom:4px;">
        New Release &bull; Team Leader Portal
      </div>
      <h2 style="margin:0 0 8px; font-size:17px; line-height:1.35; color:#223668; font-weight:800;">
        Your Dedicated Student Dashboard Is Now Live!
      </h2>
      <p style="margin:0; font-size:13px; line-height:1.6; color:#222222;">
        As an already-registered participant for <strong>${eventName}</strong> (${IDENTITY.festDates}), your dedicated Student Dashboard account has been activated. Sign in anytime to review your team details, follow live fest updates, and prepare for mandatory pre-event RSVP confirmation.
      </p>
    </div>

    <!-- Credentials & Login Methods Box -->
    <div style="margin:0 0 16px; padding:16px; background-color:#eff6ff; border:1.5px solid #223668; border-radius:8px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:8px;">
        Student Dashboard Access Credentials
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background:#ffffff; margin-bottom:12px;">
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; width:38%; background:#f8fafc;">Portal URL</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; font-size:12px; word-break:break-all;">
            <a href="${cleanLoginUrl}" target="_blank" style="color:#1d4ed8; font-weight:800; text-decoration:none;">${cleanLoginUrl}</a>
          </td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Team ID</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#223668; font-size:13px; font-weight:800; font-family:monospace;">${escapeHtml(team.teamId)}</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Registered Leader Email</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#223668; font-size:12.5px; font-weight:700; font-family:monospace; word-break:break-all;">${leaderEmail}</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">${showTempPassword ? 'Temporary Password' : 'Account Password'}</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; font-size:13px; font-weight:800; ${showTempPassword ? 'color:#b45309; font-family:monospace;' : 'color:#047857;'}">
            ${
              showTempPassword
                ? safeTempPassword
                : 'Personal password already set (hidden for your security)'
            }
          </td>
        </tr>
      </table>

      <!-- Two Ways to Login -->
      <div style="margin:0 0 12px; padding:12px; background-color:#ffffff; border:1px solid #cbd5e1; border-radius:6px;">
        <div style="font-size:11px; font-weight:800; letter-spacing:1px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
          Two Secure Ways to Sign In
        </div>
        <div style="font-size:12.5px; line-height:1.6; color:#334155;">
          <strong>Option 1 — Email &amp; Password:</strong> Enter your registered email and ${showTempPassword ? 'temporary password above, verify the quick Email OTP, and immediately set your personal password.' : 'your personal password.'}<br/>
          <strong>Option 2 — Team ID &amp; Email OTP:</strong> Switch to the <em>Team ID &amp; Email</em> tab, enter <strong>${escapeHtml(team.teamId)}</strong> + your registered email, and sign in via 6-digit email OTP.
        </div>
      </div>

      ${
        showTempPassword
          ? `
      <div style="margin:0 0 14px; padding:10px 12px; background-color:#fef3c7; border:1px solid #f59e0b; border-radius:6px; font-size:12px; line-height:1.55; color:#78350f;">
        <strong>Mandatory First-Login Security Notice:</strong> Access to dashboard tools remains locked until you complete Email OTP verification and replace your temporary password with a strong personal password (min. 8 characters with uppercase, lowercase, number &amp; special character).
      </div>`
          : ''
      }

      <div style="padding:9px 12px; background-color:#f8fafc; border-left:3px solid #223668; font-size:11.5px; color:#475569; margin-bottom:14px;">
        <strong>Exclusive Team Leader Access:</strong> For account integrity, only the Registered Team Leader holds dashboard login access. Individual teammates do not receive separate login credentials.
      </div>

      <div style="text-align:center;">
        <a href="${cleanLoginUrl}" target="_blank" style="display:inline-block; padding:12px 28px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:800; font-size:13px; text-transform:uppercase; letter-spacing:0.6px;">
          Login to Student Dashboard &rarr;
        </a>
      </div>
    </div>

    <!-- Portal Features Checklist -->
    <div style="margin:0 0 16px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:8px;">
        What You Can Do Inside Your Dashboard
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse;">
        <tr>
          <td style="padding:9px 12px; border:1px solid #d9dee9; background:#f8fafc; font-size:12.5px; color:#1e293b; line-height:1.5;">
            <strong style="color:#223668;">1. Manage Your Squad Roster:</strong> Update team member details or remove inactive members prior to the modification &amp; RSVP lock deadline.
          </td>
        </tr>
        <tr>
          <td style="padding:9px 12px; border:1px solid #d9dee9; background:#ffffff; font-size:12.5px; color:#1e293b; line-height:1.5;">
            <strong style="color:#223668;">2. Pre-Event RSVP Confirmation:</strong> Mandatory attendance confirmation runs <strong>25 Jan – 02 Feb 2027 (IST)</strong> directly inside your portal to finalize official event-day attendance sheets.
          </td>
        </tr>
        <tr>
          <td style="padding:9px 12px; border:1px solid #d9dee9; background:#f8fafc; font-size:12.5px; color:#1e293b; line-height:1.5;">
            <strong style="color:#223668;">3. Official Announcements &amp; Rulebooks:</strong> Access verified fest notices, coordinator contacts, event timings, and official rules PDFs in one place.
          </td>
        </tr>
        <tr>
          <td style="padding:9px 12px; border:1px solid #d9dee9; background:#ffffff; font-size:12.5px; color:#1e293b; line-height:1.5;">
            <strong style="color:#223668;">4. Live Status Tracking:</strong> Monitor registration verification &amp; RSVP readiness across all events registered under your email.
          </td>
        </tr>
      </table>
    </div>

    <!-- Registration Snapshot -->
    <div style="margin:0 0 14px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Registered Entry Overview
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background:#ffffff;">
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#475569; font-size:12px; font-weight:700; width:38%; background:#f5f6fa;">Event</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#c88c32; font-size:12.5px; font-weight:800;">${eventName}</td>
        </tr>
        ${
          !isSolo
            ? `<tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#475569; font-size:12px; font-weight:700; background:#f5f6fa;">Team Name</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#0f172a; font-size:12.5px; font-weight:700;">${escapeHtml(team.teamName)}</td>
        </tr>`
            : ''
        }
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#475569; font-size:12px; font-weight:700; background:#f5f6fa;">Squad Size</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#0f172a; font-size:12.5px; font-weight:700;">${escapeHtml(team.teamSize)} Participant(s)</td>
        </tr>
      </table>
    </div>

    <!-- Current Roster Table (Leader Confidential View) -->
    <div style="margin:0;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Current Team Members (Verify Inside Portal)
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background:#ffffff;">
        <thead>
          <tr style="background:#223668; color:#ffffff;">
            <th style="padding:8px 10px; border:1px solid #223668; text-align:center; font-size:11px; width:38px;">#</th>
            <th style="padding:8px 10px; border:1px solid #223668; text-align:left; font-size:11px; text-transform:uppercase;">Member Name</th>
            <th style="padding:8px 10px; border:1px solid #223668; text-align:left; font-size:11px; text-transform:uppercase;">Email</th>
          </tr>
        </thead>
        <tbody>${memberRowsHtml}</tbody>
      </table>
    </div>
  `;

  return buildResponsiveEmailDocument({
    badgeText: 'STUDENT DASHBOARD PORTAL LAUNCHED',
    title: `${BRAND_NAME} — Student Dashboard Login (${team.teamId})`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

const generateCoordinatorPortalInviteEmailHtml = ({
  coordinator = {},
  initialPassword = '',
  assignedEvents = [],
  loginUrl = `${FRONTEND_URL}/coordinator/login`
}) => {
  const cleanLoginUrl = escapeHtml(loginUrl || `${FRONTEND_URL}/coordinator/login`);
  const coordName = escapeHtml(coordinator?.name || 'Event Coordinator');
  const coordEmail = escapeHtml(coordinator?.email || '');
  const coordMobile = escapeHtml(coordinator?.mobile || '');
  const safeAssignedPassword = escapeHtml(initialPassword || '');

  const normalizedEvents = Array.isArray(assignedEvents) && assignedEvents.length > 0
    ? assignedEvents
    : (Array.isArray(coordinator?.eventIds) ? coordinator.eventIds : []).map((id) => ({
        id,
        name: getEventDisplay(id),
        category: 'Fest Event',
        teamSizeRule: 'As per Rules',
        timing: IDENTITY.festDates,
        venue: 'HIET Ghaziabad Campus'
      }));

  const eventSummaryLabel =
    normalizedEvents.length > 0
      ? normalizedEvents.map((ev) => ev.name || getEventDisplay(ev.id)).join(' & ')
      : `${BRAND_NAME} Event`;

  const eventRowsHtml =
    normalizedEvents.length > 0
      ? normalizedEvents
          .map(
            (ev, idx) => `
          <tr>
            <td style="padding:9px 10px; border:1px solid #d9dee9; color:#475569; font-size:12px; font-weight:700; width:34px; text-align:center;">${idx + 1}</td>
            <td style="padding:9px 10px; border:1px solid #d9dee9; color:#223668; font-size:12.5px; font-weight:800;">
              ${escapeHtml(ev.name || getEventDisplay(ev.id))}
              <div style="font-size:11px; font-weight:600; color:#c88c32; margin-top:2px;">
                ${escapeHtml(ev.category || 'Fest Event')}${ev.teamSizeRule ? ` &bull; ${escapeHtml(ev.teamSizeRule)}` : ''}
              </div>
            </td>
            <td style="padding:9px 10px; border:1px solid #d9dee9; color:#334155; font-size:12px; line-height:1.45;">
              <div><strong>Schedule:</strong> ${escapeHtml(ev.timing || IDENTITY.festDates)}</div>
              <div style="color:#475569; margin-top:2px;"><strong>Venue:</strong> ${escapeHtml(ev.venue || 'HIET Ghaziabad Campus')}</div>
            </td>
          </tr>`
          )
          .join('')
      : `
          <tr>
            <td colspan="3" style="padding:10px; border:1px solid #d9dee9; text-align:center; color:#64748b; font-size:12px;">
              Event assignment pending from Admin.
            </td>
          </tr>`;

  const bodyHtml = `
    <!-- Salutation -->
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${coordName}</strong>,
    </p>

    <!-- Announcement Hero Card -->
    <div style="margin:0 0 16px; padding:16px; background-color:#f2e8d9; border:1px solid #dec8a0; border-left:4px solid #c88c32; border-radius:6px;">
      <div style="font-size:10.5px; font-weight:800; letter-spacing:1.5px; text-transform:uppercase; color:#c88c32; margin-bottom:4px;">
        Event Coordinator Portal &bull; Official Access
      </div>
      <h2 style="margin:0 0 8px; font-size:17px; line-height:1.35; color:#223668; font-weight:800;">
        Your ${BRAND_NAME} Coordinator Dashboard Is Now Active!
      </h2>
      <p style="margin:0; font-size:13px; line-height:1.6; color:#222222;">
        You have been designated as an official Event Coordinator for <strong>${escapeHtml(eventSummaryLabel)}</strong> at <strong>${BRAND_NAME}</strong>, HIET Ghaziabad (${IDENTITY.festDates}). Use the portal credentials below to sign in directly, monitor live team registrations, download attendance sheets, and dispatch event-scoped notices to participants.
      </p>
    </div>

    <!-- Credentials Box -->
    <div style="margin:0 0 16px; padding:16px; background-color:#eff6ff; border:1.5px solid #223668; border-radius:8px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:8px;">
        Coordinator Dashboard Login Credentials
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background:#ffffff; margin-bottom:14px;">
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; width:38%; background:#f8fafc;">Portal URL</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; font-size:12px; word-break:break-all;">
            <a href="${cleanLoginUrl}" target="_blank" style="color:#1d4ed8; font-weight:800; text-decoration:none;">${cleanLoginUrl}</a>
          </td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Coordinator Name</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#0f172a; font-size:12.5px; font-weight:700;">${coordName}</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Login Email</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#223668; font-size:12.5px; font-weight:700; font-family:monospace; word-break:break-all;">${coordEmail}</td>
        </tr>
        ${
          safeAssignedPassword
            ? `<tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Dashboard Password</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; font-size:13px; font-weight:800; color:#b45309; font-family:monospace;">${safeAssignedPassword}</td>
        </tr>`
            : ''
        }
        ${
          coordMobile
            ? `<tr>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Registered Mobile</td>
          <td style="padding:8px 10px; border:1px solid #cbd5e1; color:#0f172a; font-size:12.5px; font-weight:700; font-family:monospace;">${coordMobile}</td>
        </tr>`
            : ''
        }
      </table>

      <div style="margin:0 0 14px; padding:10px 12px; background-color:#ffffff; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; line-height:1.55; color:#334155;">
        <strong>Direct Login Access:</strong> Sign in directly using your assigned email and password above. Keep these credentials confidential—your dashboard password is managed centrally by the Fest Admin.
      </div>

      <div style="text-align:center;">
        <a href="${cleanLoginUrl}" target="_blank" style="display:inline-block; padding:12px 28px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:6px; font-weight:800; font-size:13px; text-transform:uppercase; letter-spacing:0.6px;">
          Open Coordinator Portal &rarr;
        </a>
      </div>
    </div>

    <!-- Assigned Event(s) Details -->
    <div style="margin:0 0 16px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Assigned Event${normalizedEvents.length > 1 ? 's' : ''} &amp; Fest Schedule
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background:#ffffff;">
        <thead>
          <tr style="background:#223668; color:#ffffff;">
            <th style="padding:8px 10px; border:1px solid #223668; text-align:center; font-size:11px; width:34px;">#</th>
            <th style="padding:8px 10px; border:1px solid #223668; text-align:left; font-size:11px; text-transform:uppercase;">Event &amp; Team Size</th>
            <th style="padding:8px 10px; border:1px solid #223668; text-align:left; font-size:11px; text-transform:uppercase;">Schedule &amp; Venue</th>
          </tr>
        </thead>
        <tbody>${eventRowsHtml}</tbody>
      </table>
    </div>

    <!-- Portal Features Guide -->
    <div style="margin:0 0 16px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:8px;">
        What You Can Do Inside Your Coordinator Dashboard
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse;">
        <tr>
          <td style="padding:9px 12px; border:1px solid #d9dee9; background:#f8fafc; font-size:12.5px; color:#1e293b; line-height:1.5;">
            <strong style="color:#223668;">1. Live Event-Scoped Registrations:</strong> View real-time registered teams, leader &amp; squad member contacts, college/branch/year breakdown, and filter by status (Pending, Verified, Checked In).
          </td>
        </tr>
        <tr>
          <td style="padding:9px 12px; border:1px solid #d9dee9; background:#ffffff; font-size:12.5px; color:#1e293b; line-height:1.5;">
            <strong style="color:#223668;">2. Filtered Excel &amp; Portrait Attendance PDFs:</strong> Export formatted <code>.xlsx</code> sheets and print-ready A4 Portrait Attendance &amp; Verification PDF sheets for event-day desk check-in.
          </td>
        </tr>
        <tr>
          <td style="padding:9px 12px; border:1px solid #d9dee9; background:#f8fafc; font-size:12.5px; color:#1e293b; line-height:1.5;">
            <strong style="color:#223668;">3. Event-Scoped Email Notices &amp; Logs:</strong> Dispatch announcements, reporting updates, or rules reminders using predefined editable templates (Leader TO, Members CC) and track delivery status.
          </td>
        </tr>
        <tr>
          <td style="padding:9px 12px; border:1px solid #d9dee9; background:#ffffff; font-size:12.5px; color:#1e293b; line-height:1.5;">
            <strong style="color:#223668;">4. Pre-Event RSVP &amp; Confirmed Attendance:</strong> Monitor participant-wise confirmations (25 Jan – 02 Feb 2027 IST) and download RSVP-confirmed or complete attendance sheets.
          </td>
        </tr>
        <tr>
          <td style="padding:9px 12px; border:1px solid #d9dee9; background:#f8fafc; font-size:12.5px; color:#1e293b; line-height:1.5;">
            <strong style="color:#223668;">5. Strict Read-Only Event Isolation:</strong> Your access is strictly isolated to your assigned event(s). For team edits, status overrides, or credential assistance, contact the Admin team.
          </td>
        </tr>
      </table>
    </div>

    <div style="padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #223668; font-size:12px; line-height:1.55; color:#334155;">
      <strong>Need Assistance?</strong> For schedule updates, extra event assignments, or registration corrections, write to <a href="mailto:${IDENTITY.email}" style="color:#223668; font-weight:700; text-decoration:none;">${IDENTITY.email}</a> or contact our organizing desk on <a href="${IDENTITY.whatsappUrl}" style="color:#223668; font-weight:700; text-decoration:none;">${IDENTITY.whatsappDisplay}</a>.
    </div>
  `;

  return buildResponsiveEmailDocument({
    badgeText: 'COORDINATOR PORTAL ACCESS',
    title: `${BRAND_NAME} — Event Coordinator Portal Access (${eventSummaryLabel})`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

const generateProfilePhotoReminderEmailHtml = ({
  team,
  studentAccount = null,
  tempPassword = '',
  loginUrl = `${FRONTEND_URL}/student/login`
}) => {
  const safeTeam = team || {};
  const leaderName = escapeHtml(safeTeam.leader?.name || 'Team Leader');
  const leaderEmail = escapeHtml(safeTeam.leader?.email || '');
  const teamId = escapeHtml(safeTeam.teamId || '');
  const teamName = escapeHtml(safeTeam.teamName || '');
  const eventName = escapeHtml(getEventDisplay(safeTeam.event));
  const members = Array.isArray(safeTeam.members) ? safeTeam.members : [];

  const hasLeaderPhoto = Boolean(safeTeam.leader?.photoUrl && String(safeTeam.leader.photoUrl).trim());
  const uploadedMemberCount = members.filter(
    (m) => m?.photoUrl && String(m.photoUrl).trim()
  ).length;
  const totalParticipants = 1 + members.length;
  const uploadedTotal = (hasLeaderPhoto ? 1 : 0) + uploadedMemberCount;

  const showTempCredentials = Boolean(tempPassword && studentAccount?.mustChangePassword !== false);
  const safeLoginUrl = escapeHtml(loginUrl);

  const memberPhotoRows = [
    `
      <tr>
        <td style="padding:9px 10px; border:1px solid #d9dee9; color:#223668; font-size:12.5px; font-weight:700;">
          ${leaderName} <span style="font-size:11px; color:#64748b; font-weight:600;">(Team Leader)</span>
        </td>
        <td style="padding:9px 10px; border:1px solid #d9dee9; font-size:12px; font-weight:700; color:${hasLeaderPhoto ? '#166534' : '#b45309'}; background-color:${hasLeaderPhoto ? '#f0fdf4' : '#fffbeb'};">
          ${hasLeaderPhoto ? 'Uploaded' : 'Photo Pending'}
        </td>
      </tr>
    `,
    ...members.map((m, idx) => {
      const hasPhoto = Boolean(m?.photoUrl && String(m.photoUrl).trim());
      return `
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12.5px; font-weight:600;">
            ${escapeHtml(m?.name || `Member ${idx + 1}`)} <span style="font-size:11px; color:#64748b; font-weight:500;">(Member)</span>
          </td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; font-size:12px; font-weight:700; color:${hasPhoto ? '#166534' : '#b45309'}; background-color:${hasPhoto ? '#f0fdf4' : '#fffbeb'};">
            ${hasPhoto ? 'Uploaded' : 'Photo Pending'}
          </td>
        </tr>
      `;
    })
  ].join('');

  const loginAccessBoxHtml = showTempCredentials
    ? `
      <div style="margin:16px 0; padding:14px 16px; background-color:#fefce8; border:1.5px solid #c88c32; border-radius:8px;">
        <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#92400e; margin-bottom:8px;">
          Student Dashboard Login Details
        </div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background:#ffffff;">
          <tr>
            <td style="padding:8px 10px; border:1px solid #e2e8f0; color:#475569; font-size:12px; font-weight:700; width:40%; background:#f8fafc;">Registered Leader Email</td>
            <td style="padding:8px 10px; border:1px solid #e2e8f0; color:#223668; font-size:12px; font-weight:700; font-family:monospace; word-break:break-all;">${leaderEmail}</td>
          </tr>
          <tr>
            <td style="padding:8px 10px; border:1px solid #e2e8f0; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Temporary Password</td>
            <td style="padding:8px 10px; border:1px solid #e2e8f0; color:#b45309; font-size:13px; font-weight:800; font-family:monospace;">${escapeHtml(tempPassword)}</td>
          </tr>
        </table>
      </div>
    `
    : `
      <div style="margin:16px 0; padding:12px 14px; background-color:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; font-size:12.5px; line-height:1.55; color:#334155;">
        Sign in to the Student Dashboard using your registered email (<strong style="color:#223668;">${leaderEmail}</strong>) with your password or <strong>Team ID + Email OTP</strong>.
      </div>
    `;

  const bodyHtml = `
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${leaderName}</strong> &amp; Team <strong style="color:#c88c32;">${teamName}</strong>,
    </p>

    <div style="margin:0 0 14px; padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #c88c32;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.4px; color:#223668; text-transform:uppercase;">
        ${BRAND_NAME} &bull; PROFILE PHOTO UPLOAD NOTICE
      </div>
      <div style="font-size:12.5px; font-weight:600; color:#444444; margin-top:2px;">
        Event Dates: ${IDENTITY.festDates} &bull; Registration Last Date: 10 Feb 2027
      </div>
    </div>

    <div style="margin:0 0 16px; padding:14px; background-color:#f2e8d9; border:1px solid #dec8a0; border-radius:6px;">
      <h2 style="margin:0 0 6px; font-size:16px; color:#223668; font-weight:800;">
        Upload Profile Photos in Your Student Dashboard
      </h2>
      <p style="margin:0; font-size:13px; line-height:1.6; color:#222222;">
        Profile photos are now required on your <strong>${eventName}</strong> squad pass and physical verification roster for <strong>${BRAND_NAME}</strong> (Team ID: <strong style="font-family:monospace;">${teamId}</strong>). Please log in to your Student Dashboard and upload clear profile photographs for both yourself (<strong>Team Leader</strong>) and all <strong>Team Members</strong>.
      </p>
    </div>

    <!-- Photo Checklist Table -->
    <div style="margin:0 0 16px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Team Photo Upload Status (${uploadedTotal} / ${totalParticipants} Uploaded)
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background-color:#ffffff;">
        <thead>
          <tr style="background-color:#223668;">
            <th style="padding:9px 10px; border:1px solid #223668; text-align:left; color:#ffffff; font-size:11.5px; text-transform:uppercase;">Participant</th>
            <th style="padding:9px 10px; border:1px solid #223668; text-align:left; color:#ffffff; font-size:11.5px; text-transform:uppercase; width:34%;">Photo Status</th>
          </tr>
        </thead>
        <tbody>
          ${memberPhotoRows}
        </tbody>
      </table>
    </div>

    ${loginAccessBoxHtml}

    <!-- Step-by-Step Upload Instructions -->
    <div style="margin:16px 0; padding:16px; background-color:#eff6ff; border:1.5px solid #223668; border-radius:8px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:8px;">
        How to Upload Leader &amp; Member Photos
      </div>
      <ol style="margin:0 0 14px; padding-left:18px; font-size:12.5px; line-height:1.65; color:#1e293b;">
        <li>Visit <a href="${safeLoginUrl}" style="color:#1d4ed8; font-weight:700; text-decoration:none;">${safeLoginUrl}</a> and sign in as the Team Leader.</li>
        <li>Open the <strong>Team Roster &amp; Profile Photos</strong> panel inside your Student Dashboard.</li>
        <li>Upload or update the clear passport/profile photo for the <strong>Team Leader</strong> and each <strong>Team Member</strong> (JPG, PNG, or WEBP).</li>
        <li>Confirm that every participant card shows an uploaded photo before arriving for event-day check-in.</li>
      </ol>
      <div style="text-align:center;">
        <a href="${safeLoginUrl}" target="_blank" style="display:inline-block; padding:12px 26px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:5px; font-weight:800; font-size:12.5px; text-transform:uppercase; letter-spacing:0.6px;">
          Go to Student Dashboard &amp; Upload Photos &rarr;
        </a>
      </div>
    </div>

    <div style="padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #223668; font-size:12px; line-height:1.55; color:#334155;">
      <strong>Need Help?</strong> Reply to <a href="mailto:${IDENTITY.email}" style="color:#223668; font-weight:700; text-decoration:none;">${IDENTITY.email}</a> or reach our fest desk on WhatsApp at <a href="${IDENTITY.whatsappUrl}" style="color:#223668; font-weight:700; text-decoration:none;">${IDENTITY.whatsappDisplay}</a>.
    </div>
  `;

  return buildResponsiveEmailDocument({
    badgeText: 'ACTION REQUIRED • UPLOAD TEAM PHOTOS',
    title: `${BRAND_NAME} — Action Required: Upload Team Leader & Member Photos (${safeTeam.teamId || ''})`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

const generateScheduleExtensionEmailHtml = (
  team,
  {
    loginUrl = `${FRONTEND_URL}/student/login`,
    scheduleUrl = `${FRONTEND_URL}/schedule`,
    registrationLastDate = '10 February 2027',
    eventDatesDisplay = '26–27 February 2027 (Fri & Sat)'
  } = {}
) => {
  const safeTeam = team || {};
  const leaderName = escapeHtml(safeTeam.leader?.name || 'Team Leader');
  const teamId = escapeHtml(safeTeam.teamId || '');
  const teamName = escapeHtml(safeTeam.teamName || '');
  const eventName = escapeHtml(getEventDisplay(safeTeam.event));
  const safeLoginUrl = escapeHtml(loginUrl);
  const safeScheduleUrl = escapeHtml(scheduleUrl);

  const bodyHtml = `
    <!-- 2. Salutation -->
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${leaderName}</strong> &amp; Team <strong style="color:#c88c32;">${teamName}</strong>,
    </p>

    <!-- 3. Event Tagline -->
    <div style="margin:0 0 14px; padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #c88c32;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.4px; color:#223668; text-transform:uppercase;">
        ${BRAND_NAME} &bull; OFFICIAL SCHEDULE &amp; REGISTRATION UPDATE
      </div>
      <div style="font-size:12.5px; font-weight:600; color:#444444; margin-top:2px;">
        ${THEME_TAGLINE}
      </div>
    </div>

    <!-- 4. Important Announcement Banner -->
    <div style="margin:0 0 16px; padding:14px; background-color:#f2e8d9; border:1px solid #dec8a0; border-radius:6px;">
      <h2 style="margin:0 0 6px; font-size:16px; color:#223668; font-weight:800;">
        Fest Dates Rescheduled &amp; Registration Deadline Extended!
      </h2>
      <p style="margin:0; font-size:13px; line-height:1.65; color:#222222;">
        Please note the revised official dates for <strong>${BRAND_NAME}</strong> at HIET Ghaziabad: the annual fest will now take place on <strong>${escapeHtml(eventDatesDisplay)}</strong>, and the last date for online registration has been extended till <strong>${escapeHtml(registrationLastDate)}</strong>.<br/>
        <strong>Good news:</strong> Your existing registration for <strong>${eventName}</strong> (Team ID: <strong style="font-family:monospace;">${teamId}</strong>) remains <strong>100% confirmed &amp; valid</strong> — no re-registration is needed.
      </p>
    </div>

    <!-- 5. Revised Dates Summary Table -->
    <div style="margin:0 0 16px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Revised Fest Schedule &amp; Deadlines
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background-color:#ffffff;">
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; width:44%; background-color:#f5f6fa;">Extended Registration Last Date</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#c88c32; font-size:13px; font-weight:800;">${escapeHtml(registrationLastDate)} (11:59 PM IST)</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">New Main Fest Event Dates</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#223668; font-size:13px; font-weight:800;">${escapeHtml(eventDatesDisplay)}</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Fest Venue</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12.5px; font-weight:600;">${IDENTITY.institute}</td>
        </tr>
        <tr>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#6e6e6e; font-size:12px; font-weight:700; background-color:#f5f6fa;">Your Registration Status</td>
          <td style="padding:9px 10px; border:1px solid #d9dee9; color:#166534; font-size:12.5px; font-weight:800; background-color:#f0fdf4;">Confirmed &amp; Active (Valid for New Dates)</td>
        </tr>
      </table>
    </div>

    ${buildUnifiedTeamTablesHtml(safeTeam)}

    <!-- 6. Action / Dashboard Notice Box -->
    <div style="margin:16px 0; padding:16px; background-color:#eff6ff; border:1.5px solid #223668; border-radius:8px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:8px;">
        What You Should Do Next
      </div>
      <ul style="margin:0 0 14px; padding-left:18px; font-size:12.5px; line-height:1.65; color:#1e293b;">
        <li>Keep your Team ID (<strong style="font-family:monospace;">${teamId}</strong>) saved — no action is needed to keep your seat.</li>
        <li>Log in to the <strong>Student Dashboard</strong> to verify your squad roster and ensure Leader &amp; Member profile photos are uploaded.</li>
        <li>Share the extended <strong>10 Feb 2027</strong> free-entry registration deadline with friends or teams who haven&rsquo;t registered yet.</li>
      </ul>
      <div style="text-align:center;">
        <a href="${safeLoginUrl}" target="_blank" style="display:inline-block; margin:4px 6px; padding:11px 22px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:5px; font-weight:800; font-size:12px; text-transform:uppercase; letter-spacing:0.6px;">
          Open Student Dashboard &rarr;
        </a>
        <a href="${safeScheduleUrl}" target="_blank" style="display:inline-block; margin:4px 6px; padding:11px 20px; background-color:#c88c32; color:#ffffff; text-decoration:none; border-radius:5px; font-weight:800; font-size:12px; text-transform:uppercase; letter-spacing:0.6px;">
          View Updated Schedule &rarr;
        </a>
      </div>
    </div>

    <!-- Need Assistance -->
    <div style="padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #223668; font-size:12px; line-height:1.55; color:#334155;">
      <strong>Need Assistance?</strong> Write to <a href="mailto:${IDENTITY.email}" style="color:#223668; font-weight:700; text-decoration:none;">${IDENTITY.email}</a> or contact our organizing helpdesk on WhatsApp at <a href="${IDENTITY.whatsappUrl}" style="color:#223668; font-weight:700; text-decoration:none;">${IDENTITY.whatsappDisplay}</a>.
    </div>
  `;

  return buildResponsiveEmailDocument({
    badgeText: 'IMPORTANT SCHEDULE UPDATE',
    title: `${BRAND_NAME} — Important Update: Event Dates (26–27 Feb 2027) & Registration Extended Till 10 Feb 2027`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

const generateProjectDetailsReminderEmailHtml = ({
  team,
  studentAccount = null,
  tempPassword = '',
  loginUrl = `${FRONTEND_URL}/student/login`,
  deadlineDisplay = 'Before 20 February 2027 (up to 19 Feb 2027, 11:59 PM IST)'
}) => {
  const safeTeam = team || {};
  const leaderName = escapeHtml(safeTeam.leader?.name || 'Team Leader');
  const leaderEmail = escapeHtml(safeTeam.leader?.email || '');
  const teamId = escapeHtml(safeTeam.teamId || '');
  const teamName = escapeHtml(safeTeam.teamName || '');
  const eventName = escapeHtml(getEventDisplay(safeTeam.event || 'project-exhibition'));
  const showTempCredentials = Boolean(tempPassword && studentAccount?.mustChangePassword !== false);
  const safeLoginUrl = escapeHtml(loginUrl);

  const loginAccessBoxHtml = showTempCredentials
    ? `
      <div style="margin:16px 0; padding:14px 16px; background-color:#fefce8; border:1.5px solid #c88c32; border-radius:8px;">
        <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#92400e; margin-bottom:8px;">
          Student Dashboard Login Credentials (Team Leader Only)
        </div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background:#ffffff;">
          <tr>
            <td style="padding:8px 10px; border:1px solid #e2e8f0; color:#475569; font-size:12px; font-weight:700; width:40%; background:#f8fafc;">Registered Leader Email</td>
            <td style="padding:8px 10px; border:1px solid #e2e8f0; color:#223668; font-size:12px; font-weight:700; font-family:monospace; word-break:break-all;">${leaderEmail}</td>
          </tr>
          <tr>
            <td style="padding:8px 10px; border:1px solid #e2e8f0; color:#475569; font-size:12px; font-weight:700; background:#f8fafc;">Temporary Password</td>
            <td style="padding:8px 10px; border:1px solid #e2e8f0; color:#b45309; font-size:13px; font-weight:800; font-family:monospace;">${escapeHtml(tempPassword)}</td>
          </tr>
        </table>
      </div>
    `
    : `
      <div style="margin:16px 0; padding:12px 14px; background-color:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; font-size:12.5px; line-height:1.55; color:#334155;">
        Sign in to the Student Dashboard using your registered email (<strong style="color:#223668;">${leaderEmail}</strong>) with your password or <strong>Team ID + Email OTP</strong>.
      </div>
    `;

  const bodyHtml = `
    <p style="margin:0 0 10px; font-size:15px; line-height:1.5; color:#222222;">
      Dear <strong style="color:#223668;">${leaderName}</strong> &amp; Team <strong style="color:#c88c32;">${teamName}</strong>,
    </p>

    <div style="margin:0 0 14px; padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #c88c32;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.4px; color:#223668; text-transform:uppercase;">
        ${BRAND_NAME} &bull; PROJECT EXHIBITION SUBMISSION NOTICE
      </div>
      <div style="font-size:12.5px; font-weight:600; color:#444444; margin-top:2px;">
        Event Dates: ${IDENTITY.festDates} &bull; Submission Deadline: Before 20 Feb 2027
      </div>
    </div>

    <div style="margin:0 0 16px; padding:14px; background-color:#f2e8d9; border:1px solid #dec8a0; border-radius:6px;">
      <h2 style="margin:0 0 6px; font-size:16px; color:#223668; font-weight:800;">
        Submit Your Project Details in Your Student Dashboard
      </h2>
      <p style="margin:0; font-size:13px; line-height:1.6; color:#222222;">
        Your squad is registered for <strong>${eventName}</strong> (Team ID: <strong style="font-family:monospace;">${teamId}</strong>). Every Project Exhibition team must submit their project details directly from the <strong>Student Dashboard</strong> <strong>${escapeHtml(deadlineDisplay)}</strong>. You can also edit or update your submitted details anytime before <strong>20 Feb 2027</strong>.
      </p>
    </div>

    <!-- Required & Optional Project Fields -->
    <div style="margin:0 0 16px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:6px;">
        Details Required for Project Exhibition
      </div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%; border-collapse:collapse; background-color:#ffffff;">
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#223668; font-size:12px; font-weight:700; width:36%; background-color:#f5f6fa;">1. Title of Project</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12px;"><strong style="color:#b45309;">Mandatory</strong> &mdash; Concise title of your project (3&ndash;150 chars)</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#223668; font-size:12px; font-weight:700; background-color:#f5f6fa;">2. Project Description</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12px;"><strong style="color:#b45309;">Mandatory</strong> &mdash; Problem solved, tech stack &amp; key features</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#223668; font-size:12px; font-weight:700; background-color:#f5f6fa;">3. Project Domain</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12px;"><strong style="color:#b45309;">Mandatory</strong> &mdash; AI &amp; ML, Full Stack, Frontend Development, Python Programming, App Development, Automations, or Other</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#223668; font-size:12px; font-weight:700; background-color:#f5f6fa;">4. GitHub Repository URL</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#0d0d0d; font-size:12px;"><strong style="color:#b45309;">Mandatory</strong> &mdash; Valid GitHub repository link (<span style="font-family:monospace;">https://github.com/...</span>)</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#223668; font-size:12px; font-weight:700; background-color:#f5f6fa;">5. Live Project URL</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#475569; font-size:12px;"><strong>Optional</strong> &mdash; Deployed demo or hosted web app link</td>
        </tr>
        <tr>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#223668; font-size:12px; font-weight:700; background-color:#f5f6fa;">6. PPT or Demo Video URL</td>
          <td style="padding:8px 10px; border:1px solid #d9dee9; color:#475569; font-size:12px;"><strong>Optional</strong> &mdash; Google Drive / YouTube / Slides presentation link</td>
        </tr>
      </table>
    </div>

    ${buildUnifiedTeamTablesHtml(safeTeam)}
    ${loginAccessBoxHtml}

    <div style="margin:16px 0; padding:16px; background-color:#eff6ff; border:1.5px solid #223668; border-radius:8px;">
      <div style="font-size:11px; font-weight:800; letter-spacing:1.3px; text-transform:uppercase; color:#223668; margin-bottom:8px;">
        How to Submit Your Project Details
      </div>
      <ol style="margin:0 0 14px; padding-left:18px; font-size:12.5px; line-height:1.65; color:#1e293b;">
        <li>Visit <a href="${safeLoginUrl}" style="color:#1d4ed8; font-weight:700; text-decoration:none;">${safeLoginUrl}</a> and sign in as the Team Leader.</li>
        <li>Click <strong>&ldquo;Add Project Details&rdquo;</strong> on your dashboard Overview (or open the <strong>Registration Details</strong> tab).</li>
        <li>Fill in your Project Title, Description, Domain, mandatory GitHub link, and optional Live URL / PPT Demo link, then click <strong>Save Project Details</strong>.</li>
        <li>You may edit or refine your project details anytime before <strong>20 Feb 2027</strong>.</li>
      </ol>
      <div style="text-align:center;">
        <a href="${safeLoginUrl}" target="_blank" style="display:inline-block; padding:12px 26px; background-color:#223668; color:#ffffff; text-decoration:none; border-radius:5px; font-weight:800; font-size:12.5px; text-transform:uppercase; letter-spacing:0.6px;">
          Open Student Dashboard &amp; Submit Project &rarr;
        </a>
      </div>
    </div>

    <div style="padding:10px 12px; background-color:#f5f6fa; border-left:3px solid #223668; font-size:12px; line-height:1.55; color:#334155;">
      <strong>Need Assistance?</strong> Write to <a href="mailto:${IDENTITY.email}" style="color:#223668; font-weight:700; text-decoration:none;">${IDENTITY.email}</a> or contact our organizing helpdesk on WhatsApp at <a href="${IDENTITY.whatsappUrl}" style="color:#223668; font-weight:700; text-decoration:none;">${IDENTITY.whatsappDisplay}</a>.
    </div>
  `;

  return buildResponsiveEmailDocument({
    badgeText: 'ACTION REQUIRED • SUBMIT PROJECT DETAILS',
    title: `${BRAND_NAME} — Action Required: Submit Project Exhibition Details (${safeTeam.teamId || ''})`,
    accentColor: '#c88c32',
    bodyHtml
  });
};

module.exports = {
  BRAND_NAME,
  THEME_TAGLINE,
  FRONTEND_URL,
  resolvePublicFrontendUrl,
  EMAIL_BANNER_URL,
  WHATSAPP_GROUP_URL,
  IDENTITY,
  transporters,
  sendMailRoundRobin,
  getUniqueMemberEmails,
  buildTeamConfirmationEmailPayload,
  sendTeamConfirmationWithMembersCc,
  buildUnifiedAdminDispatchHtml,
  EVENT_DISPLAY_NAMES,
  EVENT_SIZE_LIMITS,
  getEventDisplay,
  escapeHtml,
  formatIstDisplay,
  buildResponsiveEmailDocument,
  generateRegistrationConfirmationHtml,
  generateStudentPortalInviteEmailHtml,
  generateCoordinatorPortalInviteEmailHtml,
  generateStudentOtpEmailHtml,
  generateRegistrationLeaderOtpEmailHtml,
  generateStudentPasswordResetEmailHtml,
  generateStudentPasswordChangedEmailHtml,
  generateRsvpCampaignEmailHtml,
  generateRsvpConfirmationEmailHtml,
  generateProfilePhotoReminderEmailHtml,
  generateScheduleExtensionEmailHtml,
  generateProjectDetailsReminderEmailHtml
};
