const mongoose = require('mongoose');
const crypto = require('crypto');

const generateMemberId = () => `MBR-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

const eventTeamSchema = new mongoose.Schema({
  teamId: {
    type: String,
    required: true,
    unique: true
  },
  teamName: {
    type: String,
    required: true,
    trim: true
  },
  leader: {
    name: { type: String, required: true },
    email: { type: String, required: true },
    mobile: { type: String, required: true },
    whatsapp: { type: String, required: true },
    photo: { type: String, default: '', trim: true },
    photoPublicId: { type: String, default: '', trim: true }
  },
  college: { type: String, required: true },
  course: { type: String, default: '', trim: true },
  branch: { type: String, required: true },
  year: { type: String, required: true },
  event: { type: String, required: true },
  projectDetails: {
    title: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    domain: { type: String, default: '', trim: true },
    githubUrl: { type: String, default: '', trim: true },
    liveUrl: { type: String, default: '', trim: true },
    pptOrDemoUrl: { type: String, default: '', trim: true },
    submittedAt: { type: Date, default: null },
    updatedAt: { type: Date, default: null }
  },
  teamSize: { type: Number, required: true, min: 1, max: 8 },
  members: [{
    memberId: { type: String, default: '' },
    name: { type: String, required: true },
    email: { type: String, required: true },
    mobile: { type: String, default: '' },
    college: { type: String, default: '' },
    course: { type: String, default: '' },
    year: { type: String, default: '' },
    photo: { type: String, default: '', trim: true },
    photoPublicId: { type: String, default: '', trim: true }
  }],
  studentAccountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudentAccount',
    default: null,
    index: true
  },
  appliedAt: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['pending', 'verified', 'checked-in', 'rejected'],
    default: 'pending'
  },
  adminNotes: {
    type: String,
    default: '',
    trim: true
  },
  statusUpdatedAt: {
    type: Date
  },
  exported: {
    type: Boolean,
    default: false
  },
  confirmationEmailQueued: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

// Full-text search index
eventTeamSchema.index(
  {
    teamId: 'text',
    teamName: 'text',
    'leader.name': 'text',
    'leader.email': 'text',
    'leader.mobile': 'text',
    college: 'text',
    branch: 'text',
    event: 'text'
  },
  { name: 'event_team_fulltext_idx' }
);
eventTeamSchema.index({ appliedAt: -1 });
eventTeamSchema.index({ event: 1, appliedAt: -1 });
eventTeamSchema.index({ status: 1, appliedAt: -1 });
eventTeamSchema.index({ teamName: 1 }, { name: 'team_name_lookup_idx' });
eventTeamSchema.index({ 'leader.email': 1, event: 1 }, { name: 'leader_event_lookup_idx' });
eventTeamSchema.index({ 'leader.mobile': 1 }, { name: 'leader_mobile_lookup_idx' });
eventTeamSchema.index({ 'leader.whatsapp': 1 }, { name: 'leader_whatsapp_lookup_idx' });
eventTeamSchema.index({ 'members.email': 1 }, { name: 'member_email_lookup_idx' });
eventTeamSchema.index({ 'members.mobile': 1 }, { name: 'member_mobile_lookup_idx' });

eventTeamSchema.pre('validate', function ensureMemberIds() {
  if (Array.isArray(this.members)) {
    this.members.forEach((m) => {
      if (m && !String(m.memberId || '').trim()) {
        m.memberId = m._id ? `MBR-${String(m._id).slice(-12).toUpperCase()}` : generateMemberId();
      }
    });
  }
});

eventTeamSchema.statics.generateMemberId = generateMemberId;

module.exports = mongoose.model('EventTeam', eventTeamSchema);
