const mongoose = require('mongoose');

const DEFAULT_EVENT_STATUS = {
  'code-puzzle': true,
  'project-exhibition': true,
  'robo-race': true,
  'technical-poster': true,
  'online-game': true,
  'dance-competition': true,
  'cultural-events': true,
  'rock-band': true,
  'rangoli-competition': true,
  'food-without-fire': true,
  'short-film-maker': true,
  'youth-parliament': true,
  'ad-mad-show': true,
  'nukkad-natak': true,
  'fashion-show': true,
  'treasure-hunt': true
};

const siteSettingSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'global_settings',
    unique: true
  },
  registrationOpen: {
    type: Boolean,
    default: true
  },
  closedMessage: {
    type: String,
    default: 'Online registrations for CROSSROADS 2k27 run from December 15, 2026 to February 10, 2027. The main fest takes place on February 26–27, 2027. Please contact the event helpdesk at crossroads2k27@hietgroup.org for queries.'
  },
  eventStatus: {
    type: Map,
    of: Boolean,
    default: DEFAULT_EVENT_STATUS
  },
  broadcastBanner: {
    enabled: { type: Boolean, default: false },
    text: { type: String, default: 'Welcome to CROSSROADS 2k27! Check out the schedule and register for events.' },
    link: { type: String, default: '/events' },
    level: { type: String, enum: ['info', 'warning', 'urgent', 'success'], default: 'info' }
  },
  authorityContacts: {
    directorEmail: { type: String, default: 'ag0567688@gmail.com' },
    directorName: { type: String, default: 'Dr. Pankaj Kumar Mishra' },
    chairmanEmail: { type: String, default: 'chairman@hiet.org' },
    chairmanName: { type: String, default: 'Mr. Anand Prakash' },
    secretaryEmail: { type: String, default: 'secretary@hiet.org' },
    secretaryName: { type: String, default: 'Ms. Renu Goel' },
    hodCseEmail: { type: String, default: 'ag902065@gmail.com' },
    hodCseName: { type: String, default: 'Dr. Tripti Choudhary' },
    hodMcaEmail: { type: String, default: 'ag902065@gmail.com' },
    hodMcaName: { type: String, default: 'Mr. Bhaskar Sharma' },
    hodEeEmail: { type: String, default: 'ag902065@gmail.com' },
    hodEeName: { type: String, default: 'Mr. Aman Srivastava' },
    culturalHeadEmail: { type: String, default: 'ag902065@gmail.com' },
    culturalHeadName: { type: String, default: 'Cultural Committee Head' }
  },
  dailyReportSchedule: {
    enabled: { type: Boolean, default: true },
    primaryToEmail: { type: String, default: 'kksnehapal@gmail.com', trim: true },
    ccEmails: {
      type: [String],
      default: ['sharmakomal01712@gmail.com', 'ag0567688@gmail.com']
    },
    scheduleSlotsIst: {
      type: [String],
      default: ['10:00', '13:00', '16:00']
    },
    includeExcel: { type: Boolean, default: true },
    includeEventWiseDetails: { type: Boolean, default: true },
    includeAllEvents: { type: Boolean, default: true },
    sentSlotHistory: { type: [String], default: [] },
    lastDispatchedSlotKey: { type: String, default: '' },
    lastDispatchedSlotLabel: { type: String, default: '' },
    lastDispatchedAt: { type: Date, default: null },
    lastDispatchStatus: { type: String, default: '' },
    lastDispatchError: { type: String, default: '' }
  },
  socialLinks: {
    websiteUrl: { type: String, default: 'https://crossroads-hiet.netlify.app', trim: true },
    instagramUrl: { type: String, default: 'https://www.instagram.com/hitech_college_', trim: true },
    linkedinUrl: { type: String, default: 'https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/', trim: true },
    whatsappGroupUrl: { type: String, default: 'https://chat.whatsapp.com/DaK4uonBMwd4k7s8Pv7RNu', trim: true },
    officialEmail: { type: String, default: 'crossroads2k27@hietgroup.org', trim: true },
    helplinePhone: { type: String, default: '+91 8377916454', trim: true }
  },
  rsvpConfig: {
    campaignStartIst: { type: String, default: '2027-01-25T00:00:00+05:30', trim: true },
    campaignEndIst: { type: String, default: '2027-02-02T23:59:59+05:30', trim: true },
    submissionDeadlineIst: { type: String, default: '2027-02-02T23:59:59+05:30', trim: true },
    teamModificationDeadlineIst: { type: String, default: '2027-01-24T23:59:59+05:30', trim: true },
    projectDetailsDeadlineIst: { type: String, default: '2027-02-19T23:59:59+05:30', trim: true },
    coordinatorAccessCutoffIst: { type: String, default: '2027-02-27T23:59:59+05:30', trim: true },
    round1DateIst: { type: String, default: '2027-01-25', trim: true },
    round2DateIst: { type: String, default: '2027-01-29', trim: true },
    round3DateIst: { type: String, default: '2027-02-02', trim: true },
    eventInfoOverrides: {
      type: Map,
      of: new mongoose.Schema(
        {
          venue: { type: String, default: '' },
          reportingTime: { type: String, default: '' },
          startTime: { type: String, default: '' },
          endTime: { type: String, default: '' },
          rulesSummary: { type: String, default: '' },
          reportingInstructions: { type: String, default: '' },
          whatsappGroupUrl: { type: String, default: '' },
          coordinatorContactName: { type: String, default: '' },
          coordinatorContactPhone: { type: String, default: '' },
          coordinatorContactEmail: { type: String, default: '' },
          coordinatorContactApproved: { type: Boolean, default: false }
        },
        { _id: false }
      ),
      default: {}
    }
  }
}, { timestamps: true });

const SETTINGS_TTL_MS = 10000;
let cachedSettingsDoc = null;
let cachedSettingsExpiresAt = 0;
let pendingSettingsFetch = null;

siteSettingSchema.statics.invalidateCache = function() {
  cachedSettingsDoc = null;
  cachedSettingsExpiresAt = 0;
};

// Coalesced & TTL-cached singleton getter eliminates 50x redundant DB hits under bursts
siteSettingSchema.statics.getSettings = async function({ bypassCache = false } = {}) {
  const now = Date.now();
  if (!bypassCache && cachedSettingsDoc && now < cachedSettingsExpiresAt) {
    return cachedSettingsDoc;
  }

  if (!bypassCache && pendingSettingsFetch) {
    return pendingSettingsFetch;
  }

  const loadPromise = (async () => {
    let settings = await this.findOne({ key: 'global_settings' });
    if (!settings) {
      settings = await this.create({ key: 'global_settings' });
    } else {
      let dirty = false;
      if (!settings.authorityContacts?.directorEmail || settings.authorityContacts.directorEmail === 'director@hiet.org') {
        settings.authorityContacts.directorEmail = 'ag0567688@gmail.com';
        dirty = true;
      }
      if (!settings.authorityContacts?.hodCseEmail || settings.authorityContacts.hodCseEmail === 'hodcse@hiet.org') {
        settings.authorityContacts.hodCseEmail = 'ag902065@gmail.com';
        dirty = true;
      }
      if (!settings.authorityContacts?.hodMcaEmail || settings.authorityContacts.hodMcaEmail === 'hodmca@hiet.org') {
        settings.authorityContacts.hodMcaEmail = 'ag902065@gmail.com';
        dirty = true;
      }
      if (!settings.authorityContacts?.hodEeEmail || settings.authorityContacts.hodEeEmail === 'hodee@hiet.org') {
        settings.authorityContacts.hodEeEmail = 'ag902065@gmail.com';
        dirty = true;
      }
      if (!settings.authorityContacts?.culturalHeadEmail || settings.authorityContacts.culturalHeadEmail === 'cultural@hiet.org') {
        settings.authorityContacts.culturalHeadEmail = 'ag902065@gmail.com';
        dirty = true;
      }
      if (
        settings.closedMessage &&
        (
          settings.closedMessage.includes('November 20, 2026') ||
          settings.closedMessage.includes('January 10, 2027') ||
          settings.closedMessage.includes('January 20, 2027') ||
          settings.closedMessage.includes('CROSSROADS 2026') ||
          settings.closedMessage.includes('February 5–6, 2027') ||
          settings.closedMessage.includes('February 05–06, 2027')
        )
      ) {
        settings.closedMessage = 'Online registrations for CROSSROADS 2k27 run from December 15, 2026 to February 10, 2027. The main fest takes place on February 26–27, 2027. Please contact the event helpdesk at crossroads2k27@hietgroup.org for queries.';
        dirty = true;
      }
      if (settings.closedMessage && /techfusion@hietgroup\.org/i.test(settings.closedMessage)) {
        settings.closedMessage = settings.closedMessage.replace(/techfusion@hietgroup\.org/gi, 'crossroads2k27@hietgroup.org');
        dirty = true;
      }
      if (
        settings.broadcastBanner?.text === 'Welcome to CROSSROADS 2026! Check out the schedule and register for events.' ||
        settings.broadcastBanner?.text === 'Welcome to CROSSROADS 2027! Check out the schedule and register for events.'
      ) {
        settings.broadcastBanner.text = 'Welcome to CROSSROADS 2k27! Check out the schedule and register for events.';
        dirty = true;
      }
      if (settings.eventStatus) {
        for (const [evKey, defaultVal] of Object.entries(DEFAULT_EVENT_STATUS)) {
          if (!settings.eventStatus.has(evKey)) {
            settings.eventStatus.set(evKey, defaultVal);
            dirty = true;
          }
        }
      }
      const rawDocObj = settings.toObject({ defaults: false, getters: false });
      if (!rawDocObj.dailyReportSchedule || !rawDocObj.dailyReportSchedule.primaryToEmail) {
        settings.dailyReportSchedule = {
          enabled: rawDocObj.dailyReportSchedule?.enabled ?? true,
          primaryToEmail: rawDocObj.dailyReportSchedule?.primaryToEmail || 'kksnehapal@gmail.com',
          ccEmails:
            Array.isArray(rawDocObj.dailyReportSchedule?.ccEmails) &&
            rawDocObj.dailyReportSchedule.ccEmails.length > 0
              ? rawDocObj.dailyReportSchedule.ccEmails
              : ['sharmakomal01712@gmail.com', 'ag0567688@gmail.com'],
          scheduleSlotsIst:
            Array.isArray(rawDocObj.dailyReportSchedule?.scheduleSlotsIst) &&
            rawDocObj.dailyReportSchedule.scheduleSlotsIst.length > 0
              ? rawDocObj.dailyReportSchedule.scheduleSlotsIst
              : ['10:00', '13:00', '16:00'],
          includeExcel: rawDocObj.dailyReportSchedule?.includeExcel ?? true,
          includeEventWiseDetails: rawDocObj.dailyReportSchedule?.includeEventWiseDetails ?? true,
          includeAllEvents: rawDocObj.dailyReportSchedule?.includeAllEvents ?? true,
          sentSlotHistory: rawDocObj.dailyReportSchedule?.sentSlotHistory || [],
          lastDispatchedSlotKey: rawDocObj.dailyReportSchedule?.lastDispatchedSlotKey || '',
          lastDispatchedSlotLabel: rawDocObj.dailyReportSchedule?.lastDispatchedSlotLabel || '',
          lastDispatchedAt: rawDocObj.dailyReportSchedule?.lastDispatchedAt || null,
          lastDispatchStatus: rawDocObj.dailyReportSchedule?.lastDispatchStatus || '',
          lastDispatchError: rawDocObj.dailyReportSchedule?.lastDispatchError || ''
        };
        dirty = true;
      }
      const oldInsta = rawDocObj.socialLinks?.instagramUrl || '';
      const oldLinkedin = rawDocObj.socialLinks?.linkedinUrl || '';
      if (
        !rawDocObj.socialLinks ||
        !rawDocObj.socialLinks.officialEmail ||
        oldInsta.includes('hiet.techfusion') ||
        oldLinkedin.includes('hiet-techfusion')
      ) {
        settings.socialLinks = {
          websiteUrl: rawDocObj.socialLinks?.websiteUrl || 'https://crossroads-hiet.netlify.app',
          instagramUrl: (!oldInsta || oldInsta.includes('hiet.techfusion'))
            ? 'https://www.instagram.com/hitech_college_'
            : oldInsta,
          linkedinUrl: (!oldLinkedin || oldLinkedin.includes('hiet-techfusion'))
            ? 'https://www.linkedin.com/company/hi-tech-institute-of-engineering-and-technology/'
            : oldLinkedin,
          whatsappGroupUrl: rawDocObj.socialLinks?.whatsappGroupUrl || 'https://chat.whatsapp.com/DaK4uonBMwd4k7s8Pv7RNu',
          officialEmail: rawDocObj.socialLinks?.officialEmail || 'crossroads2k27@hietgroup.org',
          helplinePhone: rawDocObj.socialLinks?.helplinePhone || '+91 8377916454'
        };
        dirty = true;
      }
      const oldCutoff = rawDocObj.rsvpConfig?.coordinatorAccessCutoffIst || '';
      if (!rawDocObj.rsvpConfig || !rawDocObj.rsvpConfig.campaignStartIst || !rawDocObj.rsvpConfig.projectDetailsDeadlineIst || oldCutoff === '2027-02-06T23:59:59+05:30') {
        settings.rsvpConfig = {
          campaignStartIst: rawDocObj.rsvpConfig?.campaignStartIst || '2027-01-25T00:00:00+05:30',
          campaignEndIst: rawDocObj.rsvpConfig?.campaignEndIst || '2027-02-02T23:59:59+05:30',
          submissionDeadlineIst: rawDocObj.rsvpConfig?.submissionDeadlineIst || '2027-02-02T23:59:59+05:30',
          teamModificationDeadlineIst: rawDocObj.rsvpConfig?.teamModificationDeadlineIst || '2027-01-24T23:59:59+05:30',
          projectDetailsDeadlineIst: rawDocObj.rsvpConfig?.projectDetailsDeadlineIst || '2027-02-19T23:59:59+05:30',
          coordinatorAccessCutoffIst: (!oldCutoff || oldCutoff === '2027-02-06T23:59:59+05:30')
            ? '2027-02-27T23:59:59+05:30'
            : oldCutoff,
          round1DateIst: rawDocObj.rsvpConfig?.round1DateIst || '2027-01-25',
          round2DateIst: rawDocObj.rsvpConfig?.round2DateIst || '2027-01-29',
          round3DateIst: rawDocObj.rsvpConfig?.round3DateIst || '2027-02-02',
          eventInfoOverrides: rawDocObj.rsvpConfig?.eventInfoOverrides || {}
        };
        dirty = true;
      }
      if (dirty) {
        await settings.save();
      }
    }

    cachedSettingsDoc = settings;
    cachedSettingsExpiresAt = Date.now() + SETTINGS_TTL_MS;
    return settings;
  })().finally(() => {
    pendingSettingsFetch = null;
  });

  if (!bypassCache) {
    pendingSettingsFetch = loadPromise;
  }
  return loadPromise;
};

module.exports = mongoose.model('SiteSetting', siteSettingSchema);
